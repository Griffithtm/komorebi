import { useEffect, useState } from 'react'

const COOLDOWN_SECONDS = 60

function storageKey(scope, email) {
  return `komorebi:otp-cooldown:${scope}:${String(email ?? '').trim().toLowerCase()}`
}

// Lưu mốc hết cooldown trong sessionStorage để tải lại trang không bỏ qua giới hạn 60s
export function readCooldownRemaining(scope, email, nowMs = Date.now()) {
  if (!email || !globalThis.sessionStorage) return 0
  try {
    const raw = globalThis.sessionStorage.getItem(storageKey(scope, email))
    const until = Number(raw)
    if (!Number.isFinite(until) || until <= nowMs) {
      if (raw) globalThis.sessionStorage.removeItem(storageKey(scope, email))
      return 0
    }
    return Math.ceil((until - nowMs) / 1000)
  } catch {
    return 0
  }
}

export function startCooldown(scope, email, seconds = COOLDOWN_SECONDS, nowMs = Date.now()) {
  if (!email || !globalThis.sessionStorage) return 0
  const until = nowMs + seconds * 1000
  try {
    globalThis.sessionStorage.setItem(storageKey(scope, email), String(until))
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
  return seconds
}

export function useOtpCooldown(scope, email) {
  const [remaining, setRemaining] = useState(() => readCooldownRemaining(scope, email))

  useEffect(() => {
    setRemaining(readCooldownRemaining(scope, email))
  }, [scope, email])

  useEffect(() => {
    if (remaining <= 0) return undefined
    const timer = globalThis.setInterval(() => {
      setRemaining(readCooldownRemaining(scope, email))
    }, 1000)
    return () => globalThis.clearInterval(timer)
  }, [remaining, scope, email])

  function trigger(seconds = COOLDOWN_SECONDS, targetEmail = email) {
    setRemaining(startCooldown(scope, targetEmail, seconds))
  }

  return { remaining, trigger }
}
