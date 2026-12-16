export function grammarDraftKey(userId, id, version) {
  return /^[1-9][0-9]*$/.test(userId ?? '') ? `komorebi:grammar:${userId}:${id}:${version}` : null
}

export function readGrammarDraft(key) {
  if (!key) return null
  try {
    const value = JSON.parse(globalThis.sessionStorage?.getItem(key) ?? 'null')
    if (!value || typeof value.answers !== 'object' || !value.answers || Array.isArray(value.answers) ||
      Object.entries(value.answers).some(([id, option]) => !/^[1-9][0-9]*$/.test(id) || ![1, 2, 3, 4].includes(option))) return null
    // Only the draft and idempotency token are restored. Server results remain authoritative.
    const submission = value.submission
    if (submission && (!/^[0-9a-f-]{36}$/i.test(submission.client_attempt_id ?? '') || !Number.isInteger(submission.version_no) ||
      !Array.isArray(submission.answers) || submission.answers.some((answer) => !/^[1-9][0-9]*$/.test(answer?.question_id ?? '') ||
        ![1, 2, 3, 4].includes(answer.option_no)))) return null
    return { answers: value.answers, submission: submission ?? null, submitted: value.submitted === true }
  } catch { return null }
}

export function writeGrammarDraft(key, value) {
  if (!key) return false
  try { globalThis.sessionStorage.setItem(key, JSON.stringify(value)); return true }
  catch { return false }
}
