import { AsyncState, Badge, Button } from '../../../shared/ui/index.js'
import { kindName, scopeName, useStudyProgress } from '../model/useStudyProgress.js'
import styles from '../Practice.module.css'

function Summary({ data, href }) {
  return <div className={styles.grid}>
    <section className={styles.panel}>
      <h2>Hôm nay</h2>
      <p>Mục tiêu ngày {data.passed_today}/{data.daily_goal} mục</p>
      <p>Streak hiện tại {data.current_streak} ngày · Kỷ lục {data.best_streak} ngày</p>
      <p>{data.total_xp} XP · Cấp {data.learner_level}</p>
      <a href={href('practice', 'review')}>Ôn hôm nay · {data.due_count} mục đến hạn</a>
    </section>
    <section className={styles.panel}>
      <h2>Mức thuộc</h2>
      {data.scopes.filter(({ scope_type }) => scope_type !== 'TOPIC').map((scope) =>
        <p key={scope.scope_type + scope.scope_key}>
          {scopeName[scope.scope_key] ?? scope.scope_key} · {scope.percent}% ({scope.mastered_count}/{scope.item_count})
        </p>)}
    </section>
  </div>
}

function Review({ items, href }) {
  if (!items.length) return <AsyncState state="empty" title="Hôm nay bạn không có mục đến hạn" />
  const word = items.find((item) => item.item_type === 'KANJI' || item.item_type === 'WORD')
  return <section className={styles.panel}>
    {items.some((item) => item.item_type === 'KANA') && <a href={href('practice', 'quiz')}>Ôn Kana đến hạn</a>}
    {word && <a href={href('practice', 'quiz') + '?type=vocabulary&level=' + word.level_code}>
      Ôn Kanji và từ vựng</a>}
    <ul className={styles.list}>
      {items.map((item) => <li className={styles.reviewItem} key={item.item_id}>
        <span lang="ja">{item.item_text}</span>
        <Badge>{kindName[item.item_type]}</Badge>
        <span>Mức {item.mastery_level}/5</span>
        <time dateTime={item.due_on}>{item.due_on.split('-').reverse().join('/')}</time>
        {item.item_type === 'GRAMMAR' && <a href={href('practice', 'grammar') + '?' + new URLSearchParams({
          item: item.item_id, level: item.level_code, status: 'DUE',
        })}>Ôn điểm ngữ pháp</a>}
      </li>)}
    </ul>
  </section>
}

export function StudyProgressPage({ screen, href }) {
  const { result, failure, retry } = useStudyProgress(screen)
  return <div className={styles.flow}>
    <h1>{screen === 'review' ? 'Ôn hôm nay' : 'Tiến độ học'}</h1>
    {failure?.status === 401 ? <AsyncState state="forbidden" title="Vui lòng đăng nhập"
      action={<a href={href('account', 'login', 'guest')}>Đăng nhập</a>} />
      : failure?.status === 403 ? <AsyncState state="forbidden" description={failure.message} />
      : failure ? <AsyncState state="error" description={failure.message}
        action={<Button variant="secondary" onClick={retry}>Thử lại</Button>} />
      : !result ? <AsyncState state="loading" />
      : screen === 'review' ? <Review items={result.items} href={href} /> : <Summary data={result} href={href} />}
  </div>
}
