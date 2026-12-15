import { useState } from 'react'
import { AsyncState, Badge, Button, ButtonLink } from '../../../shared/ui/index.js'
import { kindName, scopeName, useStudyProgress } from '../model/useStudyProgress.js'
import { practiceHref } from '../model/paths.js'
import styles from '../Practice.module.css'

const QUIZ_LEVELS = new Set(['N5', 'N4'])

function quizHref(href, item) {
  if (!QUIZ_LEVELS.has(item.level_code) || !['KANJI', 'WORD'].includes(item.item_type)) return null
  const mode = item.item_type === 'KANJI' ? 'KANJI_MEANING' : 'WORD_MEANING'
  return practiceHref(href, 'quiz', { type: 'vocabulary', mode, level: item.level_code })
}

function reviewHref(href, item) {
  if (item.item_type === 'KANA') return practiceHref(href, 'quiz', { type: 'kana', mode: 'READ' })
  if (item.item_type === 'GRAMMAR' && QUIZ_LEVELS.has(item.level_code))
    return practiceHref(href, 'grammar', { item: item.item_id, level: item.level_code, status: 'DUE' })
  if (item.item_type === 'GRAMMAR') return null
  return quizHref(href, item)
}

function Summary({ data, href }) {
  const progressScopes = data.scopes.filter(({ scope_type }) => scope_type !== 'TOPIC')
  const topicScopes = data.scopes.filter(({ scope_type }) => scope_type === 'TOPIC')
  const currentTopic = topicScopes.find(({ percent }) => percent < 100)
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
      <h2>Mức thuộc theo bảng chữ và cấp</h2>
      {progressScopes.length === 0 && <p className={styles.muted}>Chưa có dữ liệu mức thuộc.</p>}
      {progressScopes.map((scope) => {
        const label = scopeName[scope.scope_key] ?? scope.scope_key
        return <div className={styles.stackSmall} key={scope.scope_type + scope.scope_key}>
          <span>{label} · {scope.percent}% ({scope.mastered_count}/{scope.item_count})</span>
          <progress className={styles.progress} aria-label={label} value={scope.percent} max="100" />
        </div>
      })}
    </section>
    <section className={styles.panel}>
      <h2>Chủ đề đang học</h2>
      {currentTopic ? <div className={styles.stackSmall}>
        <span>{currentTopic.scope_key} · {currentTopic.percent}% ({currentTopic.mastered_count}/{currentTopic.item_count})</span>
        <progress className={styles.progress} aria-label={currentTopic.scope_key} value={currentTopic.percent} max="100" />
      </div> : <p className={styles.muted}>Chưa có chủ đề đang học.</p>}
    </section>
  </div>
}

function Review({ items, href }) {
  const [kind, setKind] = useState('')
  if (!items.length) return <AsyncState state="empty" title="Hôm nay bạn không có mục đến hạn" />
  const visible = kind ? items.filter((item) => item.item_type === kind) : items
  const word = items.find((item) => item.item_type === 'KANJI' || item.item_type === 'WORD')
  const wordReview = word && quizHref(href, word)
  return <section className={styles.panel}>
    <div className={styles.headerActions}>
      <h2>Mục cần ôn</h2>
      <div className={styles.row}>
        {items.some((item) => item.item_type === 'KANA') && <a className={styles.secondaryLink}
          href={practiceHref(href, 'quiz', { type: 'kana', mode: 'READ' })}>Ôn Kana · chọn bảng</a>}
        {wordReview && <a className={styles.secondaryLink} href={wordReview}>
          {word.item_type === 'KANJI' ? 'Ôn kanji' : 'Ôn từ vựng'}</a>}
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
        {reviewHref(href, item) ? <a href={reviewHref(href, item)}>
          {item.item_type === 'KANA' ? 'Ôn Kana · chọn bảng' : item.item_type === 'GRAMMAR' ? 'Ôn điểm ngữ pháp' :
            item.item_type === 'KANJI' ? 'Ôn kanji' : 'Ôn từ vựng'}</a>
          : <span className={styles.muted}>Chưa có đường ôn cho cấp này</span>}
      </li>)}
    </ul>
    {items.length >= 100 && <p className={styles.muted} role="status">Danh sách ôn hôm nay hiển thị tối đa 100 mục.</p>}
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
  const nextLevel = result?.scopes.find(({ scope_type, percent }) => scope_type === 'LEVEL' && percent < 100)
  const nextTopic = result?.scopes.find(({ scope_type, percent }) => scope_type === 'TOPIC' && percent < 100)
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
          <h2>Cấp học tiếp theo</h2>
          {nextLevel ? <>
            <strong className={styles.goalCount}>{nextLevel.scope_key}</strong>
            <p>{nextLevel.percent}% đã thuộc · {nextLevel.mastered_count}/{nextLevel.item_count} mục</p>
            <progress className={styles.progress} aria-label={'Tiến độ ' + nextLevel.scope_key}
              value={nextLevel.percent} max="100" />
          </> : <p>Chưa có dữ liệu cấp học tiếp theo.</p>}
          <ButtonLink href={href('practice', 'kana')}>Mở bảng Kana</ButtonLink>
        </section>
        <section className={styles.panel + ' ' + styles.dashboardCard}>
          <h2>Chủ đề tiếp theo</h2>
          {nextTopic ? <>
            <strong>{nextTopic.scope_key}</strong>
            <p>{nextTopic.percent}% đã thuộc · {nextTopic.mastered_count}/{nextTopic.item_count} mục</p>
            <progress className={styles.progress} aria-label={'Tiến độ ' + nextTopic.scope_key}
              value={nextTopic.percent} max="100" />
          </> : <p>Chưa có chủ đề đang học.</p>}
        </section>
      </div>
      <section className={styles.panel + ' ' + styles.dashboardCard}>
        <h2>Bài được giao</h2>
        <ButtonLink href={href('classes', 'assignments')} variant="secondary">Xem bài được giao</ButtonLink>
      </section>
      <div className={styles.dashboardGrid}>
        <section className={styles.panel + ' ' + styles.dashboardCard} aria-label="Thống kê hoạt động">
          <h2>Thống kê hoạt động</h2>
          <AsyncState state="empty" title="Chưa có dữ liệu thống kê chính thức" />
        </section>
        <section className={styles.panel + ' ' + styles.dashboardCard} aria-label="Huy hiệu">
          <h2>Huy hiệu</h2>
          <AsyncState state="empty" title="Huy hiệu sẽ hiển thị sau khi có nguồn award chính thức" />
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
