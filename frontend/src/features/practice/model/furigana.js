export function parseFurigana(text) {
  const tokens = []
  let offset = 0
  for (const match of text.matchAll(/\{([^{}|]+)\|([^{}|]+)\}/gu)) {
    if (match.index > offset) tokens.push({ text: text.slice(offset, match.index), offset })
    tokens.push({ text: match[1], reading: match[2], offset: match.index })
    offset = match.index + match[0].length
  }
  if (offset < text.length) tokens.push({ text: text.slice(offset), offset })
  return tokens
}
