import { useState } from 'react'
import { AsyncState, Badge, Button, ButtonLink, Select } from '../../../shared/ui/index.js'
import { kindName, scopeName, useStudyProgress } from '../model/useStudyProgress.js'
import { useDashboardContext } from '../model/useDashboardContext.js'
import { currentLevelScopes, currentTopic, pendingAssignments, formatDashboardDeadline } from '../model/dashboard.js'
import { practiceHref } from '../model/paths.js'
import { reviewDistance, vietnamDay } from '../model/reviewDate.js'
import { reviewHref } from '../model/review.js'
import styles from '../Practice.module.css'

const QUIZ_LEVELS = new Set(['N5', 'N4'])

function quizHref(href, item) {
  if (!QUIZ_LEVELS.has(item.level_code) || !['KANJI', 'WORD'].includes(item.item_type)) return null
  const mode = item.item_type === 'KANJI' ? 'KANJI_MEANING' : 'WORD_MEANING'
  return practiceHref(href, 'quiz', { type: 'vocabulary', mode, level: item.level_code })
}

function Summary({ data, href }) {
  const progressScopes = data.scopes.filter(({ scope_type }) => (scope_type === 'LEVEL' || scope_type === 'KANA_TABLE'))
  const context = useDashboardContext()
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
        <span>Mục tiêu ngày {data.passed_today}/{data.daily_goal} mục</span><p>Mỗi mục có lượt đạt trong ngày tính một lần, dù làm lại nhiều lần. Quiz đúng, viết đạt (trừ Tô), hoặc đúng mọi bài tập ngữ pháp được tính; chỉ xem/nghe và làm đề không tăng mục tiêu.</p>
        {data.daily_goal > 0 && <progress className={styles.progress} aria-label="Mục tiêu ngày" value={data.passed_today} max={data.daily_goal} />}
      </div>
      <a className={styles.secondaryLink} href={href('practice', 'review')}>Ôn hôm nay · {data.due_count} mục đến hạn</a>
    </section>
    <section className={styles.panel}>
      <h2>Mức thuộc theo bảng chữ và cấp</h2>
      <p className={styles.muted}>Đã thuộc là mức 4–5. Mức 1–3 và lượt Tô chưa tăng phần trăm; đạt trước hạn ôn giữ nguyên mức. Phần trăm = số mục mức 4–5 / tổng số mục, làm tròn xuống. Hiragana và Katakana tính riêng từng bảng (không tính COMBO). Cấp N5/N4 tính Kanji và từ vựng, không tính Kana/ngữ pháp.</p>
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
      <TopicProgress scopes={data.scopes} context={context} href={href} />
    </section>
  </div>
}

function Review({ items, href, hasMore }) {
  const [kind, setKind] = useState('')
  const [period, setPeriod] = useState('ALL')
  if (!items.length) return <AsyncState state="empty" title="Hôm nay bạn không có mục đến hạn" />
  const today = vietnamDay()
  const overdue = items.filter((item) => item.due_on < today).length
  const dueToday = items.filter((item) => item.due_on === today).length
  const visible = items.filter((item) => (!kind || item.item_type === kind) &&
    (period === 'ALL' || (period === 'OVERDUE' ? item.due_on < today : item.due_on === today)))
  const words = ['KANJI', 'WORD'].map((kind) => items.find((item) => item.item_type === kind)).filter(Boolean)
  return <section className={styles.panel}>
    <div className={styles.headerActions}>
      <h2>Mục cần ôn</h2>
      <div className={styles.row}>
        {items.some((item) => item.item_type === 'KANA') && <ButtonLink variant="secondary"
          href={practiceHref(href, 'quiz', { type: 'kana', mode: 'READ' })}>Ôn Kana · chọn bảng</ButtonLink>}
        {words.map((word) => <ButtonLink key={word.item_id} variant="secondary" href={quizHref(href, word)}>
          {word.item_type === 'KANJI' ? 'Ôn kanji' : 'Ôn từ vựng'}</ButtonLink>)}
      </div>
    </div>
    <p role="status">{overdue} mục quá hạn · {dueToday} mục đến hạn hôm nay{hasMore ? ' (trong các mục đã tải)' : ''}.</p>
    {hasMore && <p className={styles.muted}>Còn mục chưa tải. Tải thêm để cập nhật số lượng và kết quả lọc.</p>}
    <Select label="Hạn ôn" value={period} onChange={(event) => setPeriod(event.target.value)}>
      <option value="ALL">Tất cả hạn ôn</option>
      <option value="OVERDUE">Quá hạn</option>
      <option value="TODAY">Đến hạn hôm nay</option>
    </Select>
    <div className={styles.row} role="group" aria-label="Loại mục cần ôn">
      <Button variant={kind === '' ? 'primary' : 'secondary'} aria-pressed={kind === ''} onClick={() => setKind('')}>Tất cả</Button>
      {[...new Set(items.map((item) => item.item_type))].map((value) =>
        <Button key={value} variant={kind === value ? 'primary' : 'secondary'} aria-pressed={kind === value}
          onClick={() => setKind(value)}>{kindName[value]}</Button>)}
    </div>
    <p className={styles.muted}>Hiển thị {visible.length}/{items.length} mục đã tải.</p>
    {!visible.length && <AsyncState state="empty" title="Không có mục phù hợp với bộ lọc"
      description={hasMore ? 'Thử đổi bộ lọc hoặc tải thêm mục đến hạn.' : 'Thử đổi bộ lọc để xem các mục cần ôn khác.'} />}
    <ul className={styles.reviewList}>
      {visible.map((item) => <li className={styles.reviewItem} key={item.item_id}>
        <div className={styles.stackSmall}>
          <div className={styles.row}><strong lang="ja">{item.item_text}</strong><Badge>{kindName[item.item_type]}</Badge></div>
          <span className={styles.muted}>Mức {item.mastery_level}/5 · Hạn ôn <time dateTime={item.due_on}>{item.due_on.split('-').reverse().join('/')}</time> · {reviewDistance(item.due_on)}</span>
        </div>
        {reviewHref(href, item) ? <ButtonLink variant="secondary" href={reviewHref(href, item)}>
          {item.item_type === 'KANA' ? 'Ôn chữ Kana này' : item.item_type === 'GRAMMAR' ? 'Ôn điểm ngữ pháp' :
            item.item_type === 'KANJI' ? 'Ôn kanji' : 'Ôn từ vựng'}</ButtonLink>
          : <span className={styles.muted}>Chưa có đường ôn cho cấp này</span>}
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

function TopicProgress({ scopes, context, href }) {
  if (!context.result) return <AsyncState state="loading" />
  const { account, topics } = context.result
  const error = account.error ?? topics.error
  if (error) return <StudyState failure={error} retry={context.retry} href={href} />
  const level = account.data.current_level
  if (!['N5', 'N4'].includes(level)) return <p>Chủ đề kanji và từ vựng dành cho cấp N5 hoặc N4.</p>
  const topic = currentTopic(scopes, topics.data.items, level)
  if (!topic) return <p>Không có chủ đề chưa hoàn thành trong dữ liệu cấp đang học.</p>
  return <div className={styles.stackSmall}>
    <strong>{topic.name}</strong><p>Chủ đề đầu tiên theo thứ tự của cấp đang học chưa đạt 100%. Phần trăm tính số Kanji và từ vựng có mức thuộc 4–5 trên tổng số mục của chủ đề.</p>
    <span>{topic.percent}% đã thuộc · {topic.mastered_count}/{topic.item_count} mục</span>
    <progress className={styles.progress} aria-label={topic.name} value={topic.percent} max="100" />
  </div>
}

function PendingWork({ items }) {
  const pending = pendingAssignments(items)
  if (!pending.length) return <p>Bạn không có bài giao đang mở cần hoàn thành.</p>
  return <ul className={styles.list}>{pending.map((item) => <li key={item.id}>
    <strong>{item.title}</strong> · {item.class_name}
    <p>Hạn nộp <time dateTime={item.due_at}>{formatDashboardDeadline(item.due_at)}</time></p>
  </li>)}</ul>
}

export function LearnerDashboardPage({ href }) {
  const { result, failure, retry } = useStudyProgress('progress')
  const context = useDashboardContext()
  const account = context.result?.account
  const level = account?.data?.current_level
  const levels = result ? currentLevelScopes(result.scopes, level) : []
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
          <strong className={styles.goalCount}>{result.passed_today} / {result.daily_goal}</strong><p>Mỗi mục đạt tính một lần/ngày: quiz đúng, viết đạt (trừ Tô), hoặc đúng mọi bài tập ngữ pháp. Chỉ xem/nghe và làm đề không tính.</p>
          {result.daily_goal > 0 && <progress className={styles.progress} aria-label="Mục học đã đạt"
            max={result.daily_goal} value={Math.min(result.passed_today, result.daily_goal)} />}
          <ButtonLink href={href('account', 'profile')} variant="text">Điều chỉnh mục tiêu</ButtonLink>
        </section>
      </div>
      <div className={styles.dashboardGrid}>
        <section className={styles.panel + ' ' + styles.dashboardCard}>
          <h2>Cấp đang học</h2>
          {!context.result ? <AsyncState state="loading" /> : account.error ?
            <StudyState failure={account.error} retry={context.retry} href={href} /> : <>
            <p>{level === 'INTRO' ? 'Nhập môn' : level || 'Bạn chưa chọn cấp học.'}</p>
            {levels.map((scope) => <div key={scope.scope_key}>
              <strong>{scopeName[scope.scope_key] ?? scope.scope_key}</strong>
              <p>{scope.percent}% đã thuộc · {scope.mastered_count}/{scope.item_count} mục</p>
              <progress className={styles.progress} aria-label={scopeName[scope.scope_key] ?? scope.scope_key}
                value={scope.percent} max="100" />
            </div>)}
            {levels.length === 0 && <p>Chưa có dữ liệu tiến độ cho cấp đang học.</p>}
            <a href={href('account', 'profile')}>Cài đặt cấp học</a>
          </>}
          <ButtonLink href={href('practice', 'kana')}>Mở bảng Kana</ButtonLink>
        </section>
        <section className={styles.panel + ' ' + styles.dashboardCard}>
          <h2>Chủ đề đang học</h2>
          <TopicProgress scopes={result.scopes} context={context} href={href} />
        </section>
      </div>
      <section className={styles.panel + ' ' + styles.dashboardCard}>
        <h2>Bài giao cần hoàn thành</h2>
        {!context.result ? <AsyncState state="loading" /> : context.result.assignments.error ?
          <StudyState failure={context.result.assignments.error} retry={context.retry} href={href} /> :
          <PendingWork items={context.result.assignments.data.items} />}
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
  const { result, failure, retry, loadMore, loadingMore, pageFailure } = useStudyProgress(screen)
  return <div className={styles.flow}>
    <header className={styles.heading}>
      <h1>{screen === 'review' ? 'Ôn tập hôm nay' : 'Nhìn lại hành trình của bạn'}</h1>
      {screen === 'review' ? result && <p className={styles.muted}>Đã tải {result.items.length} mục đến hạn{result.next_cursor ? ' · còn mục chưa tải' : ''}.</p>
        : <p className={styles.muted}>Theo dõi nhịp học và mức thuộc theo từng nhóm nội dung.</p>}
    </header>
    {!result ? <StudyState failure={failure} retry={retry} href={href} />
      : screen === 'review' ? <Review items={result.items} href={href} hasMore={Boolean(result.next_cursor)} /> : <Summary data={result} href={href} />}
    {screen === 'review' && result?.next_cursor && <section aria-label="Tải tiếp hàng ôn" aria-busy={loadingMore}>
      {pageFailure && <p role="alert">{pageFailure.message}</p>}
      <Button variant="secondary" disabled={loadingMore} onClick={loadMore}>
        {loadingMore ? 'Đang tải…' : pageFailure ? 'Thử tải tiếp' : 'Tải thêm mục đến hạn'}
      </Button>
    </section>}
  </div>
}
