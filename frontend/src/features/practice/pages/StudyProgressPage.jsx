import { useState } from 'react'
import { AsyncState, Badge, Button, ButtonLink } from '../../../shared/ui/index.js'
import { kindName, scopeName, useStudyProgress } from '../model/useStudyProgress.js'
import styles from '../Practice.module.css'

function Summary({ data, href }) {
  return <div className={styles.grid}>
    <section className={styles.panel}>
      <h2>Nhịp học</h2>
      <dl className={styles.metrics}>
        <div><dt>Chuỗi hiện tại</dt><dd>{data.current_streak} ngày</dd></div>
        <div><dt>Kỷ lục</dt><dd>{data.best_streak} ngày</dd></div>
        <div><dt>Điểm kinh nghiệm</dt><dd>{data.total_xp} XP</dd></div>
        <div><dt>Cấp độ</dt><dd>{data.learner_level}</dd></div>
      </dl>
      <div className={styles.stackSmall}>
        <span>Mục tiêu ngày {data.passed_today}/{data.daily_goal} mục</span>
        {data.daily_goal > 0 && <progress className={styles.progress} aria-label="Mục tiêu ngày" value={data.passed_today} max={data.daily_goal} />}
      </div>
      <a className={styles.secondaryLink} href={href('practice', 'review')}>Ôn hôm nay · {data.due_count} mục đến hạn</a>
    </section>
    <section className={styles.panel}>
      <h2>Mức thuộc từng nhóm</h2>
      {data.scopes.filter(({ scope_type }) => scope_type !== 'TOPIC').map((scope) => {
        const label = scopeName[scope.scope_key] ?? scope.scope_key
        return <div className={styles.stackSmall} key={scope.scope_type + scope.scope_key}>
          <span>{label} · {scope.percent}% ({scope.mastered_count}/{scope.item_count})</span>
          <progress className={styles.progress} aria-label={label} value={scope.percent} max="100" />
        </div>
      })}
    </section>
  </div>
}

function Review({ items, href }) {
  const [kind, setKind] = useState('')
  if (!items.length) return <AsyncState state="empty" title="Hôm nay bạn không có mục đến hạn" />
  const visible = kind ? items.filter((item) => item.item_type === kind) : items
  const word = items.find((item) => item.item_type === 'KANJI' || item.item_type === 'WORD')
  return <section className={styles.panel}>
    <div className={styles.headerActions}>
      <h2>Mục cần ôn</h2>
      <div className={styles.row}>
        {items.some((item) => item.item_type === 'KANA') && <a className={styles.secondaryLink} href={href('practice', 'quiz')}>Ôn Kana đến hạn</a>}
        {word && <a className={styles.secondaryLink} href={href('practice', 'quiz') + '?type=vocabulary&level=' + word.level_code}>
          Ôn Kanji và từ vựng</a>}
      </div>
    </div>
    <div className={styles.row} role="group" aria-label="Loại mục cần ôn">
      <Button variant={kind === '' ? 'primary' : 'secondary'} aria-pressed={kind === ''} onClick={() => setKind('')}>Tất cả</Button>
      {[...new Set(items.map((item) => item.item_type))].map((value) =>
        <Button key={value} variant={kind === value ? 'primary' : 'secondary'} aria-pressed={kind === value}
          onClick={() => setKind(value)}>{kindName[value]}</Button>)}
    </div>
    <ul className={styles.reviewList}>
      {visible.map((item) => <li className={styles.reviewItem} key={item.item_id}>
        <div className={styles.stackSmall}>
          <div className={styles.row}><strong lang="ja">{item.item_text}</strong><Badge>{kindName[item.item_type]}</Badge></div>
          <span className={styles.muted}>Mức {item.mastery_level}/5 · Hạn ôn <time dateTime={item.due_on}>{item.due_on.split('-').reverse().join('/')}</time></span>
        </div>
        {item.item_type === 'GRAMMAR' && <a href={href('practice', 'grammar') + '?' + new URLSearchParams({
          item: item.item_id, level: item.level_code, status: 'DUE',
        })}>Ôn điểm ngữ pháp</a>}
      </li>)}
    </ul>
  </section>
}

function StudyState({ failure, retry, href }) {
  if (failure?.status === 401) return <AsyncState state="forbidden" title="Vui lòng đăng nhập"
    action={<ButtonLink href={href('account', 'login', 'guest')}>Đăng nhập</ButtonLink>} />
  if (failure?.status === 403) return <AsyncState state="forbidden" description={failure.message} />
  if (failure) return <AsyncState state="error" description={failure.message}
    action={<Button variant="secondary" onClick={retry}>Thử lại</Button>} />
  return <AsyncState state="loading" />
}

export function LearnerDashboardPage({ href }) {
  const { result, failure, retry } = useStudyProgress('progress')
  return <div className={styles.flow}>
    <header className={styles.heading}>
      <h1>Hôm nay của bạn</h1>
      <p className={styles.muted}>Ôn mục đến hạn, theo dõi mục tiêu và học từng chút mỗi ngày.</p>
    </header>
    {!result ? <StudyState failure={failure} retry={retry} href={href} /> : <>
      <div className={styles.dashboardGrid}>
        <section className={styles.panel + ' ' + styles.dashboardReview}>
          <h2>Ôn tập hôm nay</h2>
          <strong className={styles.dueCount}>{result.due_count}</strong>
          <p>{result.due_count ? 'mục đến hạn cần ôn' : 'mục đến hạn. Bạn đã ôn xong hôm nay.'}</p>
          <ButtonLink href={href('practice', result.due_count ? 'review' : 'quiz')}>
            {result.due_count ? 'Ôn ngay' : 'Làm Quiz'}
          </ButtonLink>
          <span className={styles.reviewGlyph} lang="ja" aria-hidden="true">復習</span>
        </section>
        <section className={styles.panel + ' ' + styles.dashboardCard}>
          <h2>Mục tiêu hôm nay</h2>
          <strong className={styles.goalCount}>{result.passed_today} / {result.daily_goal}</strong>
          {result.daily_goal > 0 && <progress className={styles.progress} aria-label="Mục học đã đạt"
            max={result.daily_goal} value={Math.min(result.passed_today, result.daily_goal)} />}
          <ButtonLink href={href('account', 'profile')} variant="text">Điều chỉnh mục tiêu</ButtonLink>
        </section>
      </div>
      <div className={styles.dashboardGrid}>
        <section className={styles.panel + ' ' + styles.dashboardCard}>
          <h2>Chặng học tiếp theo</h2>
          <p>Ôn lại hiragana và katakana theo nhịp của bạn.</p>
          <ButtonLink href={href('practice', 'kana')}>Mở bảng Kana</ButtonLink>
        </section>
        <section className={styles.panel + ' ' + styles.dashboardCard}>
          <h2>Bài được giao</h2>
          <ButtonLink href={href('classes', 'assignments')} variant="secondary">Xem bài được giao</ButtonLink>
        </section>
      </div>
      <div className={styles.grid}>
        {[['Chuỗi ngày học', result.current_streak + ' ngày', 'Kỷ lục ' + result.best_streak + ' ngày'],
          ['Điểm kinh nghiệm', result.total_xp + ' XP', 'Cấp người học ' + result.learner_level]].map(([label, value, detail]) => (
          <section className={styles.panel + ' ' + styles.dashboardCard} key={label}>
            <h2>{label}</h2>
            <strong className={styles.goalCount}>{value}</strong>
            <a href={href('practice', 'progress')}>{detail}</a>
          </section>
        ))}
      </div>
    </>}
  </div>
}

export function StudyProgressPage({ screen, href }) {
  const { result, failure, retry } = useStudyProgress(screen)
  return <div className={styles.flow}>
    <header className={styles.heading}>
      <h1>{screen === 'review' ? 'Ôn tập hôm nay' : 'Nhìn lại hành trình của bạn'}</h1>
      {screen === 'review' ? result && <p className={styles.muted}>{result.items.length} mục đến hạn hôm nay.</p>
        : <p className={styles.muted}>Theo dõi nhịp học và mức thuộc theo từng nhóm nội dung.</p>}
    </header>
    {!result ? <StudyState failure={failure} retry={retry} href={href} />
      : screen === 'review' ? <Review items={result.items} href={href} /> : <Summary data={result} href={href} />}
  </div>
}
