import { AsyncState, Button, Select } from '../../../shared/ui/index.js'
import { AudioCue } from '../components/AudioCue.jsx'
import { usePublicKana } from '../model/usePublicKana.js'
import { useKanaMatching } from '../model/useKanaMatching.js'
import styles from '../Practice.module.css'

function MatchingRound({ items }) {
  const game = useKanaMatching(items)
  if (!game.kana.length) return <AsyncState state="empty" title="Bảng này chưa có học liệu để ghép cặp" />
  return <>
    <p>Đã ghép {game.matched.length}/{game.kana.length} cặp · Sai {game.mistakes} lần · Thời gian {game.elapsed} giây</p>
    <div className={styles.matchingBoard}>
      {['kana', 'romaji'].map((side) => <div key={side} className={styles.stackSmall} role="group"
        aria-label={side === 'kana' ? 'Chọn chữ Kana' : 'Chọn romaji'}>
        <h3>{side === 'kana' ? 'Kana' : 'Romaji'}</h3>
        {game[side].map((item) => {
          const matched = game.matched.includes(item.id)
          return <Button key={item.id} variant={game.selected[side] === item.id ? 'primary' : 'secondary'}
            disabled={matched} aria-pressed={game.selected[side] === item.id}
            onClick={() => game.choose(side, item.id)}>
            <span lang={side === 'kana' ? 'ja' : undefined}>{side === 'kana' ? item.glyph : item.romaji}</span>
            {matched && ' · Đã ghép'}
          </Button>
        })}
      </div>)}
    </div>
    <p role="status">{game.message}</p>
    {game.lastMatch && <div><p>Nghe lại: {game.lastMatch.glyph} — {game.lastMatch.romaji}</p>
      <AudioCue key={game.lastMatch.id} item={game.lastMatch} autoPlay /></div>}
    <Button variant="secondary" onClick={game.restart}>{game.complete ? 'Chơi lượt mới' : 'Trộn lại và chơi lại'}</Button>
  </>
}

export function KanaMatchingGame() {
  const model = usePublicKana(true)
  return <section className={styles.panel} aria-label="Ghép cặp Kana–romaji">
    <h2>Ghép cặp Kana–romaji</h2>
    <p>Ghép tối đa 6 cặp, chọn ở cột nào trước cũng được. Ghép đúng sẽ phát audio nếu có MP3; bạn có thể bấm nghe lại.</p>
    <Select label="Bảng chữ" value={model.script} onChange={(event) => model.changeScript(event.target.value)}>
      <option value="HIRAGANA">Hiragana</option><option value="KATAKANA">Katakana</option>
    </Select>
    {model.loading ? <AsyncState state="loading" /> : model.error ? <AsyncState state="error" description={model.error.message}
      action={<Button onClick={model.retry}>Thử lại</Button>} /> :
      <MatchingRound key={model.script} items={model.rows.flatMap((row) => row.cells.filter(Boolean))} />}
    <p>Trò chơi không cộng XP hoặc mức thuộc và không lưu kết quả khi rời trang. Làm quiz để ghi nhận tiến độ.</p>
  </section>
}
