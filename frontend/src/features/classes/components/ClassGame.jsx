import { Button, Select, Table } from '../../../shared/ui/index.js'
import { useClassGame } from '../model/useClassGame.js'
import styles from '../pages/ClassesFlowPage.module.css'

export function ClassGame() {
  const game = useClassGame()
  return <section className={styles.panel} aria-label="Đấu nhóm">
    {!game.session ? <>
      <p>Chọn số đội để thi nhận diện kana và kanji trên một màn hình. Điểm chỉ giữ trong lượt chơi này.</p>
      <Select label="Số đội" value={game.count} onChange={game.changeCount}>
        {[2, 3, 4, 5].map((count) => <option key={count}>{count}</option>)}
      </Select>
      <Button onClick={game.begin}>Bắt đầu đấu nhóm</Button>
    </> : <>
      {game.question ? <>
        <h2>Lượt đội {game.turn + 1}</h2>
        <p className={styles.glyph} lang="ja">{game.question.glyph}</p>
        <div className={styles.actions}>
          {game.question.choices.map((choice) => <Button key={choice} variant="secondary" onClick={() => game.answer(choice)} disabled={Boolean(game.session.feedback)}>{choice}</Button>)}
        </div>
        <p role="status">{game.session.feedback}</p>
        {game.session.feedback && <Button onClick={game.advance}>Tiếp tục</Button>}
      </> : <h2>Kết quả đấu nhóm</h2>}
      <Table caption="Điểm theo đội" columns={[{ key: 'team', label: 'Đội' }, { key: 'score', label: 'Điểm', numeric: true }]}
        rows={game.session.scores.map((score, index) => ({ id: index, team: 'Đội ' + (index + 1), score }))} />
      <Button variant="text" onClick={game.reset}>{game.question ? 'Thoát lượt chơi' : 'Chơi lại'}</Button>
    </>}
  </section>
}
