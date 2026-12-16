export function resolveStudyLevel(requestedLevel, currentLevel) {
  if (['N5', 'N4'].includes(requestedLevel)) return requestedLevel
  return currentLevel === 'N4' ? 'N4' : 'N5'
}
