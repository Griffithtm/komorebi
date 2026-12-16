import { useState } from 'react'
import { AsyncState, Button, Select } from '../../../shared/ui/index.js'
import { usePublicKana } from '../model/usePublicKana.js'
import { AudioCue } from '../components/AudioCue.jsx'
import { KanaQuizPage } from './KanaQuizPage.jsx'
import { KanaMatchingGame } from './KanaMatchingGame.jsx'
import { shuffleKana } from '../model/useKanaMatching.js'
import styles from '../Practice.module.css'

function Flashcards() {
  const model = usePublicKana(true)
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [deck, setDeck] = useState(null)
  const items = deck ?? model.rows.flatMap((row) => row.cells.filter(Boolean))
  const item = items[index]
  function move(direction) { setIndex((value) => (value + direction + items.length) % items.length); setFlipped(false) }
  return <section className={styles.panel} aria-label="Flashcard Kana">
    <Select label="Bảng chữ" value={model.script} onChange={(event) => {
      model.changeScript(event.target.value); setIndex(0); setFlipped(false); setDeck(null)
    }}><option value="HIRAGANA">Hiragana</option><option value="KATAKANA">Katakana</option></Select>
    {model.loading ? <AsyncState state="loading" /> : model.error ? <AsyncState state="error" description={model.error.message}
      action={<Button onClick={model.retry}>Thử lại</Button>} /> : !item ? <AsyncState state="empty" title="Bảng này chưa có học liệu" /> : <>
      <p>Thẻ {index + 1}/{items.length}</p>
      <Button variant="secondary" className={styles.flashcard} aria-label={flipped ? 'Ẩn cách đọc' : 'Lật thẻ xem cách đọc'} aria-pressed={flipped}
        onClick={() => setFlipped((value) => !value)}>
        <span lang="ja" className={styles.glyph}>{item.glyph}</span>
        {flipped && <span>{item.romaji}</span>}
      </Button>
      {flipped && <AudioCue key={item.id} item={item} />}
      <div className={styles.row}>
        <Button variant="secondary" onClick={() => move(-1)}>Thẻ trước</Button>
        <Button onClick={() => move(1)}>Thẻ tiếp</Button>
        <Button variant="secondary" onClick={() => {
          setDeck(shuffleKana(items)); setIndex(0); setFlipped(false)
        }}>Trộn thẻ</Button>
      </div>
      <p>Tự lật thẻ để nhớ cách đọc. Flashcard không cộng XP hoặc mức thuộc; làm quiz để ghi nhận kết quả.</p>
    </>}
  </section>
}

export function KanaGamePage({ href, settings }) {
  const [mode, setMode] = useState('flashcard')
  return <div className={styles.flow}>
    <h1>Trò chơi Kana</h1>
    <div className={styles.row} role="group" aria-label="Cách chơi">
      <Button variant={mode === 'flashcard' ? 'primary' : 'secondary'} aria-pressed={mode === 'flashcard'} onClick={() => setMode('flashcard')}>Flashcard lật thẻ</Button>
      <Button variant={mode === 'quiz' ? 'primary' : 'secondary'} aria-pressed={mode === 'quiz'} onClick={() => setMode('quiz')}>Thử thách 5 câu</Button>
      <Button variant={mode === 'matching' ? 'primary' : 'secondary'} aria-pressed={mode === 'matching'} onClick={() => setMode('matching')}>Ghép cặp Kana–romaji</Button>
    </div>
    {mode === 'flashcard' ? <Flashcards /> : mode === 'matching' ? <KanaMatchingGame /> : <KanaQuizPage href={href} settings={settings} game />}
  </div>
}
