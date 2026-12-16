import { httpClient } from '../../../shared/api/httpClient.js'

const path = '/api/v1/'
const id = encodeURIComponent
const patch = (body) => ({ method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

export function applicationHistory(signal) {
  return httpClient(`${path}classes/teacher-applications/history`, { signal })
}

export function applicationRecord(applicationId, signal) {
  return httpClient(`${path}classes/teacher-applications/history/${id(applicationId)}`, { signal })
}

export function publicProfile(signal) {
  return httpClient(`${path}classes/teaching/public-profile`, { signal })
}

export function updateVisibility(body) {
  return httpClient(`${path}classes/teaching/visibility`, patch(body))
}

export function suspensionImpact(applicationId, signal) {
  return httpClient(`${path}admin/teachers/${id(applicationId)}/impact`, { signal })
}

export function archiveImpact(classId, signal) {
  return httpClient(`${path}classes/${id(classId)}/archive-impact`, { signal })
}

export function memberResults(classId, learnerId, signal) {
  return httpClient(`${path}classes/${id(classId)}/members/${id(learnerId)}/results`, { signal })
}

export function classSummary(classId, signal) {
  return httpClient(`${path}classes/my/${id(classId)}/summary`, { signal })
}

export function compareClasses(signal) {
  return httpClient(`${path}classes/teaching/comparison`, { signal })
}

export function assignmentResults(classId, signal) {
  return httpClient(`${path}classes/${id(classId)}/reports/assignments`, { signal })
}

export function followUp(classId, signal) {
  return httpClient(`${path}classes/${id(classId)}/reports/follow-up`, { signal })
}

export function weeklyActivity(classId, signal) {
  return httpClient(`${path}classes/${id(classId)}/reports/weeks`, { signal })
}

export function examBreakdown(classId, signal) {
  return httpClient(`${path}classes/${id(classId)}/reports/exams`, { signal })
}

export function commentLog(classId, signal) {
  return httpClient(`${path}classes/${id(classId)}/reports/feedback`, { signal })
}

export function contentWarnings(classId, signal) {
  return httpClient(`${path}classes/${id(classId)}/reports/unavailable-content`, { signal })
}

export function reminderAudience(classId, assignmentId, signal) {
  return httpClient(`${path}classes/${id(classId)}/assignments/${id(assignmentId)}/reminders`, { signal })
}

export function sendReminders(classId, assignmentId) {
  return httpClient(`${path}classes/${id(classId)}/assignments/${id(assignmentId)}/reminders`, { method: 'POST' })
}

export function groupFeedback(classId, assignmentId, body) {
  return httpClient(`${path}classes/${id(classId)}/assignments/${id(assignmentId)}/feedback`, patch(body))
}

export function extendDeadlines(classId, body) {
  return httpClient(`${path}classes/${id(classId)}/deadlines`, patch(body))
}

export function deadlineCalendar(signal) {
  return httpClient(`${path}classes/my-assignments/calendar`, { signal })
}

export function myFeedback(signal) {
  return httpClient(`${path}classes/my-assignments/feedback`, { signal })
}

export function myExamResults(signal) {
  return httpClient(`${path}classes/my-assignments/exam-results`, { signal })
}

export function grammarChecklist(assignmentId, signal) {
  return httpClient(`${path}classes/my-assignments/${id(assignmentId)}/grammar`, { signal })
}

export function submissionReceipt(assignmentId, signal) {
  return httpClient(`${path}classes/my-assignments/${id(assignmentId)}/receipt`, { signal })
}

export function memberOverview(classId, signal) {
  return httpClient(`${path}classes/${id(classId)}/reports/members`, { signal })
}
