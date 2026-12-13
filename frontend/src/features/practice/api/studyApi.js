import { httpClient } from '../../../shared/api/httpClient.js'

export function readStudyPage(screen, signal) {
  return httpClient(screen === 'review' ? '/api/v1/study/review' : '/api/v1/study/progress', { signal })
}

export function readItemMastery(id, signal) {
  return httpClient('/api/v1/study/items/' + encodeURIComponent(id) + '/mastery', { signal })
}
