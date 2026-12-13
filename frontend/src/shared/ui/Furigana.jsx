import { Fragment } from 'react'

export function Furigana({ text }) {
  const tokens = []
  let offset = 0
  for (const match of text.matchAll(/\{([^{}|]+)\|([^{}|]+)\}/gu)) {
    if (match.index > offset)
      tokens.push(<Fragment key={offset}>{text.slice(offset, match.index)}</Fragment>)
    tokens.push(<ruby key={match.index}>{match[1]}<rt>{match[2]}</rt></ruby>)
    offset = match.index + match[0].length
  }
  if (offset < text.length) tokens.push(<Fragment key={offset}>{text.slice(offset)}</Fragment>)
  return <span lang="ja">{tokens}</span>
}
