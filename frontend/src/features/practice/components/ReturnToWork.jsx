export function ReturnToWork({ assignmentReturnHref, href, target }) {
  if (assignmentReturnHref) return <a href={assignmentReturnHref}>Quay về bài giao</a>
  if (target?.returnTo === 'review') return <a href={href('practice', 'review')}>Quay về ôn hôm nay</a>
  return null
}
