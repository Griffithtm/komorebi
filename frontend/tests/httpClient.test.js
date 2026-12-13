import assert from 'node:assert/strict'
import test from 'node:test'
import { httpClient } from '../src/shared/api/httpClient.js'

test('đọc JSON và chỉ gắn bearer khi nhận token tường minh', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/transport-test?value=%E6%97%A5')
    assert.equal(options.headers.get('Accept'), 'application/json')
    assert.equal(options.headers.get('Authorization'), 'Bearer test-value')
    assert.equal(options.redirect, 'error')
    return Response.json({ value: '日' })
  })

  const result = await httpClient('/transport-test?value=%E6%97%A5', { token: 'test-value' })

  assert.deepEqual(result, { value: '日' })
})

test('trả null khi phản hồi không có nội dung và loại header bearer ngoài token', async (t) => {
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    assert.equal(options.method, 'DELETE')
    assert.equal(options.headers.has('Authorization'), false)
    return new Response(null, { status: 204, headers: { 'content-type': 'application/json' } })
  })

  const result = await httpClient('/transport-test', {
    method: 'DELETE',
    headers: { Authorization: 'Bearer ignored-value' },
  })

  assert.equal(result, null)
})

test('giữ hợp đồng lỗi và trạng thái HTTP nhận từ máy chủ', async (t) => {
  const body = { error_code: 'TEST_ERROR', message: 'Lỗi kiểm thử.', request_id: 'request-example' }
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(body), {
    status: 422,
    headers: { 'content-type': 'application/problem+json; charset=utf-8' },
  }))

  await assert.rejects(httpClient('/transport-test'), { ...body, status: 422 })
})

test('chuẩn hóa lỗi HTTP có nội dung HTML hoặc JSON hỏng', async (t) => {
  for (const contentType of ['text/html', 'application/json']) {
    const fetchMock = t.mock.method(globalThis, 'fetch', async () => new Response('<h1>Error</h1>', {
      status: 502,
      headers: { 'content-type': contentType },
    }))

    await assert.rejects(httpClient('/transport-test'), {
      error_code: null,
      message: 'Không thể hoàn tất yêu cầu.',
      request_id: null,
      status: 502,
    })
    fetchMock.mock.restore()
  }
})

test('báo lỗi nếu phản hồi thành công không đọc được như JSON', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('{', {
    headers: { 'content-type': 'application/json' },
  }))

  await assert.rejects(httpClient('/transport-test'), {
    error_code: null,
    message: 'Máy chủ trả dữ liệu không hợp lệ.',
    request_id: null,
    status: 200,
  })
})

test('chuẩn hóa lỗi mạng và giữ nguyên lý do hủy', async (t) => {
  t.mock.method(globalThis, 'fetch', async (_url, { signal }) => {
    if (signal?.aborted) throw signal.reason
    throw new TypeError('Failed to fetch')
  })

  await assert.rejects(httpClient('/transport-test'), {
    error_code: null,
    message: 'Không thể kết nối đến máy chủ.',
    request_id: null,
    status: null,
  })

  const reason = new Error('Người dùng đã hủy.')
  const signal = AbortSignal.abort(reason)
  await assert.rejects(httpClient('/transport-test', { signal }), (error) => error === reason)
})

test('từ chối địa chỉ ngoài origin và ký tự có thể đổi cách đọc địa chỉ', async (t) => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json(null))

  for (const path of ['https://example.invalid', '//example.invalid', '/\\example.invalid', '/\t/example.invalid']) {
    await assert.rejects(httpClient(path, { token: 'test-value' }), TypeError)
  }

  assert.equal(request.mock.callCount(), 0)
})
