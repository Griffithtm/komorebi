export function practiceTarget() {
  const query = new URLSearchParams(globalThis.location?.search ?? '')
  return { item: query.get('item'), script: query.get('script'), level: query.get('level'), mode: query.get('mode'), word: query.get('word'), returnTo: query.get('return') }
}

export function practiceHref(href, screen, parameters = {}) {
  const base = href('practice', screen)
  const url = new URL(base, globalThis.location?.href ?? 'http://localhost')
  for (const [key, value] of Object.entries(parameters)) {
    if (value != null) url.searchParams.set(key, value)
  }
  return url.pathname + url.search + url.hash
}
