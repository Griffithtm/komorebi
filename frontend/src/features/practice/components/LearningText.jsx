import { Furigana } from '../../../shared/ui/Furigana.jsx'
import { parseFurigana } from '../model/furigana.js'

export function LearningText({ text, showFurigana = true }) {
  return showFurigana ? <Furigana text={text} />
    : <span lang="ja">{parseFurigana(text).map((token) => token.text).join('')}</span>
}
