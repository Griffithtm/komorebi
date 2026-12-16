import { Badge, Button } from '../../../shared/ui/index.js'
import { useClassGame } from '../model/useClassGame.js'
import { ClassIcon } from './ClassIcon.jsx'
import styles from '../pages/ClassesFlowPage.module.css'
import ui from './ClassGame.module.css'

export function ClassGame() {
  const game = useClassGame()
  const { session, question, turn, round, rounds } = game
  if (!session) return <div className={ui.session}>
    <section className={styles.card} aria-label="Đấu nhóm">
      <div className={ui.intro}>
        <span className={styles.iconBox}><ClassIcon name="game" /></span>
        <div><h2>Thiết lập lượt chơi</h2><p className={styles.muted}>Các đội lần lượt trả lời trên cùng một màn hình.</p></div>
      </div>
      <fieldset className={styles.publicFields}>
        <legend>Số đội</legend>
        <div className={ui.options}>
          {[2, 3, 4, 5].map((count) => <label key={count}>
            <input name="teams" type="radio" value={count} checked={game.count === count} onChange={game.changeCount} />
            {count} đội
          </label>)}
        </div>
      </fieldset>
      <fieldset className={styles.publicFields}>
        <legend>Nội dung thi</legend>
        <div className={ui.options}>
          <label>
            <input name="mode" type="radio" value="kana" checked={game.mode === 'kana'} onChange={game.changeMode} />
            <span><strong>Kana</strong><small>Chọn cách đọc romaji</small></span>
            <span lang="ja">あ</span>
          </label>
          <label>
            <input name="mode" type="radio" value="kanji" checked={game.mode === 'kanji'} onChange={game.changeMode} />
            <span><strong>Kanji</strong><small>Chọn nghĩa tiếng Việt</small></span>
            <span lang="ja">学</span>
          </label>
        </div>
      </fieldset>
    </section>
    <section className={styles.card}>
      <div className={ui.intro}><ClassIcon name="award" /><h2>Thông tin trận đấu</h2></div>
      <dl className={ui.rules} aria-live="polite">
        <div><dt>Nội dung</dt><dd>{game.mode === 'kana' ? 'Kana' : 'Kanji'}</dd></div>
        <div><dt>Lượt mỗi đội</dt><dd>{rounds}</dd></div>
        <div><dt>Tổng số câu</dt><dd>{game.count * rounds}</dd></div>
      </dl>
      <p className={styles.muted}>Mỗi câu đúng được 1 điểm. Điểm chỉ lưu trong phiên này.</p>
      <Button onClick={game.begin}>Bắt đầu đấu nhóm <ClassIcon name="arrow" /></Button>
    </section>
  </div>

  const bestScore = Math.max(...session.scores)
  const leaders = session.scores.flatMap((score, index) => score === bestScore ? [index + 1] : [])

  return <div className={ui.session}>
    <section className={styles.card} aria-label="Đấu nhóm">
      {question ? <>
        <div className={styles.subhead}>
          <h2>Lượt đội {turn + 1}</h2>
          <Badge>Vòng {round}/{rounds} · Câu {session.index + 1}/{session.questions.length}</Badge>
        </div>
        <div className={ui.question}>
          <p>{session.mode === 'kana' ? 'Chọn cách đọc romaji.' : 'Chọn nghĩa tiếng Việt.'}</p>
          <strong lang="ja">{question.glyph}</strong>
        </div>
        <div className={ui.choices}>
          {question.choices.map((choice) => <Button key={choice} variant="secondary"
            data-correct={Boolean(session.feedback) && choice === question.answer}
            data-picked={choice === session.choice} onClick={() => game.answer(choice)} disabled={Boolean(session.feedback)}>
            {session.feedback && choice === question.answer && <ClassIcon name="check" />}
            {choice === session.choice && choice !== question.answer && <ClassIcon name="close" />}
            {choice}
          </Button>)}
        </div>
        <div className={styles.subhead}>
          <p role="status" className={ui.result}>{session.feedback}</p>
          {session.feedback && <Button onClick={game.advance}>
            {session.index + 1 === session.questions.length ? 'Xem kết quả' : 'Tiếp tục'} <ClassIcon name="arrow" />
          </Button>}
        </div>
      </> : <>
        <div className={ui.intro}><span className={styles.iconBox}><ClassIcon name="award" /></span><h2>Kết quả đấu nhóm</h2></div>
        <p role="status" className={ui.result}>
          {leaders.length === session.scores.length ? 'Các đội hòa nhau' : leaders.length === 1
            ? 'Đội ' + leaders[0] + ' chiến thắng' : 'Đồng hạng nhất · Đội ' + leaders.join(', ')}
        </p>
        <p>Điểm cao nhất là {bestScore} / {rounds}.</p>
      </>}
      <Button key={question ? 'exit' : 'replay'} variant={question ? 'text' : 'primary'} onClick={game.reset}>{question ? 'Thoát lượt chơi' : 'Chơi lại'}</Button>
    </section>
    <section className={styles.card}>
      <h2>Điểm theo đội</h2>
      <ol className={ui.scores}>
        {session.scores.map((score, index) => <li key={index} aria-current={question && index === turn ? 'step' : undefined}>
          <span>Đội {index + 1}</span>
          {!question && score === bestScore && <ClassIcon name="award" />}
          <strong>{score} điểm</strong>
        </li>)}
      </ol>
    </section>
  </div>
}
