function errorText(value) {
  return typeof value === 'string' && value.trim() ? value : null
}

function apiError(status, fallback, body) {
  return Object.assign(new Error(errorText(body?.message) ?? fallback), {
    error_code: errorText(body?.error_code),
    request_id: errorText(body?.request_id),
    status,
  })
}

function wasAborted(error, signal) {
  return error?.name === 'AbortError' || signal?.aborted
}

export async function httpClient(path, { token, ...options } = {}) {
  if (
    typeof path !== 'string' ||
    !path.startsWith('/') ||
    path.startsWith('//') ||
    /[\\\s\p{Cc}]/u.test(path)
  ) {
    throw new TypeError('Đường dẫn API phải bắt đầu bằng một dấu / và được mã hóa.')
  }

  const baseUrl = (import.meta.env?.VITE_API_BASE_URL ?? '').replace(/\/$/, '')
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  if (options.method && !['GET', 'HEAD', 'OPTIONS'].includes(options.method.toUpperCase())) {
    headers.set('X-Komorebi-Request', '1')
  }
  headers.delete('Authorization')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const request = { ...options, headers }
  // Chặn chuyển hướng khi yêu cầu mang token.
  if (token) request.redirect = 'error'

  let response
  try {
    response = await fetch(`${baseUrl}${path}`, request)
  } catch (error) {
    if (wasAborted(error, options.signal)) throw error
    throw apiError(null, 'Không thể kết nối đến máy chủ.')
  }

  if (response.ok && ([204, 205].includes(response.status) || options.method?.toUpperCase() === 'HEAD')) {
    return null
  }

  const mediaType = response.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase()
  let body
  if (mediaType === 'application/json' || mediaType?.endsWith('+json')) {
    try {
      body = await response.json()
    } catch (error) {
      if (wasAborted(error, options.signal)) throw error
    }
  }

  if (!response.ok) {
    // Tự phát hiện phiên hết hạn hoặc tài khoản bị vô hiệu hóa khi đang dùng hệ thống
    if (response.status === 401 && body?.error_code === 'AUTHENTICATION_REQUIRED') {
      globalThis.dispatchEvent?.(new Event('komorebi:unauthorized'))
    }
    throw apiError(response.status, 'Không thể hoàn tất yêu cầu.', body)
  }
  if (body === undefined) throw apiError(response.status, 'Máy chủ trả dữ liệu không hợp lệ.')

  return body
}
