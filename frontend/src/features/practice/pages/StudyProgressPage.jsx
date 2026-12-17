import { useState } from 'react'
import { AsyncState, Badge, Button, ButtonLink, Select } from '../../../shared/ui/index.js'
import { kindName, scopeName, useStudyProgress } from '../model/useStudyProgress.js'
import { useDashboardContext } from '../model/useDashboardContext.js'
import { currentLevelScopes, currentTopic, pendingAssignments, formatDashboardDeadline,
  dailyGoalMessage, xpProgress, formatDashboardDay } from '../model/dashboard.js'
import { practiceHref } from '../model/paths.js'
import { reviewDistance, vietnamDay } from '../model/reviewDate.js'
import { reviewHref } from '../model/review.js'
import styles from '../Practice.module.css'
import dash from './Dashboard.module.css'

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

function TopicProgress({ scopes, context, href, action = false }) {
  if (!context.result) return <AsyncState state="loading" />
  const { account, topics } = context.result
  const error = account.error ?? topics.error
  if (error) return <StudyState failure={error} retry={context.retry} href={href} />
  const level = account.data.current_level
  if (level === 'INTRO' && action) return <>
    <p>Làm quen Hiragana và Katakana trước khi khám phá chủ đề Kanji và từ vựng.</p>
    <ButtonLink variant="secondary" href={href('practice', 'kana')}>Học bảng Kana</ButtonLink>
  </>
  if (!['N5', 'N4'].includes(level)) return <p>Chủ đề kanji và từ vựng dành cho cấp N5 hoặc N4.</p>
  const topic = currentTopic(scopes, topics.data.items, level)
  if (!topic) return <p>Không có chủ đề chưa hoàn thành trong dữ liệu cấp đang học.</p>
  return <div className={styles.stackSmall}>
    <strong>{topic.name}</strong>
    {!action && <p>Chủ đề đầu tiên theo thứ tự của cấp đang học chưa đạt 100%. Phần trăm tính số Kanji và từ vựng có mức thuộc 4–5 trên tổng số mục của chủ đề.</p>}
    <span>{topic.percent}% đã thuộc · {topic.mastered_count}/{topic.item_count} mục</span>
    <progress className={styles.progress} aria-label={topic.name} value={topic.percent} max="100" />
    {action && <>
      <p className={styles.muted}>Còn {topic.item_count - topic.mastered_count} mục để thuộc cả chủ đề.</p>
      <ButtonLink variant="secondary" href={href('dictionary', 'topics') + '?' + new URLSearchParams({ level, topic_id: topic.scope_key })}>Tiếp tục chủ đề</ButtonLink>
    </>}
  </div>
}

function PendingWork({ items }) {
  const pending = pendingAssignments(items)
  const now = Date.now()
  if (!pending.length) return <p>Bạn không có bài giao đang mở cần hoàn thành.</p>
  return <>
    <ul className={dash.assignmentList}>{pending.slice(0, 3).map((item) => <li key={item.id}>
      <div><strong>{item.title}</strong><p className={styles.muted}>{item.class_name}</p></div>
      <div className={dash.assignmentMeta}>
        <Badge tone={Date.parse(item.due_at) < now ? 'danger' : 'neutral'}>
          {Date.parse(item.due_at) < now ? 'Quá hạn' : item.submission_status === 'IN_PROGRESS' ? 'Đang làm' : 'Chưa bắt đầu'}
        </Badge>
        <time dateTime={item.due_at}>Hạn {formatDashboardDeadline(item.due_at)}</time>
      </div>
    </li>)}</ul>
    {pending.length > 3 && <p className={styles.muted}>Còn {pending.length - 3} bài giao đang mở khác.</p>}
  </>
}

function DashboardReviewPreview({ href, today }) {
  const { result, failure, retry } = useStudyProgress('review')
  return <section className={styles.panel + ' ' + dash.reviewPreview} aria-label="Hàng ôn xem trước">
    <div className={styles.headerActions}><div><h2>Cần ôn tiếp</h2><p className={styles.muted}>Các mục đến hạn, xếp theo hạn ôn.</p></div>
      <a href={href('practice', 'review')}>Xem tất cả</a></div>
    {!result ? <StudyState failure={failure} retry={retry} href={href} /> : !result.items.length ? <>
      <p>Không còn mục đến hạn trong hàng ôn hiện tại. Bạn có thể bắt đầu một lượt luyện mới.</p>
      <ButtonLink variant="secondary" href={href('practice', 'quiz')}>Luyện thêm với Quiz</ButtonLink>
    </> : <>
      <ul className={dash.reviewList}>{result.items.slice(0, 5).map((item) => <li key={item.item_id}>
        <div className={styles.stackSmall}>
          <div className={styles.row}><strong lang="ja">{item.item_text}</strong><Badge>{kindName[item.item_type]}</Badge></div>
          <span className={styles.muted}>Mức {item.mastery_level}/5 · {reviewDistance(item.due_on, today)}</span>
        </div>
        {reviewHref(href, item) && <ButtonLink variant="secondary" href={reviewHref(href, item)}>
          <span>Ôn ngay<span className={dash.srOnly}> {item.item_text}</span></span>
        </ButtonLink>}
      </li>)}</ul>
      {(result.items.length > 5 || result.next_cursor) && <p className={styles.muted}>Đang hiển thị 5 mục đầu hàng ôn. Mở tất cả để xem đầy đủ.</p>}
    </>}
  </section>
}

export function LearnerDashboardPage({ href }) {
  const { result, failure, retry } = useStudyProgress('progress')
  const context = useDashboardContext()
  const account = context.result?.account
  const level = account?.data?.current_level
  const levels = result ? currentLevelScopes(result.scopes, level) : []
  const name = typeof account?.data?.full_name === 'string' ? account.data.full_name.trim() : ''
  const topic = result && account?.data && context.result?.topics.data
    ? currentTopic(result.scopes, context.result.topics.data.items, level) : null
  const topicHref = topic ? href('dictionary', 'topics') + '?' + new URLSearchParams({ level, topic_id: topic.scope_key }) : null
  const levelQuery = ['N5', 'N4'].includes(level) ? { level } : {}
  const quizLink = practiceHref(href, 'quiz', { type: level === 'INTRO' ? 'kana' : 'vocabulary', ...levelQuery })
  const nextHref = result?.due_count ? href('practice', 'review') : topicHref ?? (level === 'INTRO' ? href('practice', 'kana') : quizLink)
  const xp = result ? xpProgress(result.total_xp) : null
  return <div className={styles.flow + ' ' + dash.dashboard}>
    <header className={styles.headerActions + ' ' + dash.welcome}>
      <div className={styles.heading}>
      <p className={dash.eyebrow}>{name ? 'Chào ' + name : 'Chào bạn'}, cùng học thêm một chút</p>
      <h1>Hôm nay của bạn</h1>
      <p className={styles.muted}>{result ? result.due_count ? `Bạn có ${result.due_count} mục đến hạn cần ôn.` : 'Một ngày mới để củng cố những điều đã học.' : 'Đang chuẩn bị góc học tập của bạn…'}</p>
      </div>
      <div className={dash.welcomeMeta}>
        {result && <time dateTime={result.today}>{formatDashboardDay(result.today)}</time>}
        {account?.data && <Badge>{level === 'INTRO' ? 'Nhập môn' : level || 'Chưa chọn cấp'} · Cấp đang học</Badge>}
      </div>
    </header>
    {!result ? <StudyState failure={failure} retry={retry} href={href} /> : <>
      <dl className={dash.metrics} aria-label="Tổng quan học tập">
        <div><dt>Mục đến hạn</dt><dd>{result.due_count}</dd><dd className={dash.metricDetail}>Ôn lại để ghi nhớ lâu hơn</dd></div>
        <div><dt>Mục tiêu hôm nay</dt><dd>{result.passed_today}<span> / {result.daily_goal}</span></dd>
          <dd className={dash.metricDetail}>
          {result.daily_goal > 0 && <progress className={styles.progress} aria-label="Mục học đã đạt" max={result.daily_goal} value={Math.min(result.passed_today, result.daily_goal)} />}
          {dailyGoalMessage(result.passed_today, result.daily_goal)}</dd></div>
        <div><dt>Chuỗi ngày học</dt><dd>{result.current_streak}<span> ngày</span></dd><dd className={dash.metricDetail}>Kỷ lục {result.best_streak} ngày</dd></div>
        <div><dt>Tổng XP · Cấp {result.learner_level}</dt><dd>{result.total_xp}<span> XP</span></dd>
          <dd className={dash.metricDetail}>
          <progress className={styles.progress} aria-label="XP tới cấp tiếp theo" max={500} value={xp.earned} />
          Còn {xp.remaining} XP tới cấp {result.learner_level + 1}</dd></div>
      </dl>
      <section className={dash.nextAction} aria-label="Việc nên làm tiếp theo">
        <div><p className={dash.eyebrow}>Bước tiếp theo</p>
          <h2>{result.due_count ? 'Ôn lại trước khi học mới' : topic ? 'Tiếp tục chủ đề của bạn' : level === 'INTRO' ? 'Bắt đầu từ những chữ Kana' : 'Sẵn sàng cho một lượt luyện mới'}</h2>
          <p>{result.due_count ? `${result.due_count} mục đang chờ bạn trong hàng ôn hôm nay.` : topic ? topic.name : 'Chọn một hoạt động ngắn và học theo nhịp của mình.'}</p>
        </div>
        <ButtonLink href={nextHref}>{result.due_count ? 'Ôn ngay' : topic ? 'Tiếp tục học' : level === 'INTRO' ? 'Học bảng Kana' : 'Làm Quiz'}</ButtonLink>
      </section>
      <div className={dash.mainGrid}>
        <DashboardReviewPreview href={href} today={result.today} />
        <div className={dash.sideColumn}>
        <section className={styles.panel}>
          <div className={styles.headerActions}><h2>Tiến độ cấp đang học</h2><a href={href('practice', 'progress')}>Chi tiết</a></div>
          {!context.result ? <AsyncState state="loading" /> : account.error ?
            <StudyState failure={account.error} retry={context.retry} href={href} /> : <>
            {levels.map((scope) => <div className={styles.stackSmall} key={scope.scope_key}>
              <div className={styles.headerActions}><strong>{scopeName[scope.scope_key] ?? scope.scope_key}</strong><strong className={dash.percent}>{scope.percent}%</strong></div>
              <progress className={styles.progress} aria-label={scopeName[scope.scope_key] ?? scope.scope_key} value={scope.percent} max="100" />
              <p className={styles.muted}>{scope.mastered_count}/{scope.item_count} mục đã thuộc · Còn {scope.item_count - scope.mastered_count} mục</p>
            </div>)}
            {levels.length === 0 && <p>Chưa có dữ liệu tiến độ cho cấp đang học.</p>}
          </>}
          <details className={dash.calculation}><summary>Cách tính mức thuộc</summary><p>Mức 4–5 được tính là đã thuộc. Nhập môn tính riêng hai bảng Kana; N5/N4 tính Kanji và từ vựng. Phần trăm được làm tròn xuống.</p></details>
        </section>
        <section className={styles.panel}>
          <h2>Chủ đề đang học</h2>
          <TopicProgress scopes={result.scopes} context={context} href={href} action />
        </section>
        </div>
      </div>
      <section className={styles.panel} aria-label="Bài giao gần hạn">
        <div className={styles.headerActions}><div><h2>Bài giao gần hạn</h2><p className={styles.muted}>Tối đa 3 bài đang mở, ưu tiên hạn gần nhất.</p></div>
          <a href={href('classes', 'assignments')}>Xem bài được giao</a></div>
        {!context.result ? <AsyncState state="loading" /> : context.result.assignments.error ?
          <StudyState failure={context.result.assignments.error} retry={context.retry} href={href} /> :
          <PendingWork items={context.result.assignments.data.items} />}
      </section>
      <section className={styles.panel} aria-label="Luyện tập nhanh">
        <h2>Luyện tập nhanh</h2>
        <nav className={dash.quickLinks} aria-label="Chọn hoạt động học">
          {[['Quiz', quizLink, 'Nhận diện chữ và từ'], ['Luyện viết', href('practice', 'writing'), 'Tô nét hoặc nhớ viết'],
            ['Ngữ pháp', practiceHref(href, 'grammar', levelQuery), 'Học cấu trúc và làm bài'],
            ['Phát âm', practiceHref(href, 'pronunciation', levelQuery), 'Nghe mẫu, luyện cách đọc']].map(([label, link, description]) =>
            <ButtonLink variant="secondary" className={dash.quickLink} key={label} href={link}><strong>{label}</strong><span>{description}</span></ButtonLink>)}
        </nav>
        <details className={dash.calculation}><summary>Mục tiêu ngày và XP được tính thế nào?</summary>
          <p>Mỗi mục học có lượt đạt chỉ tính một lần trong ngày Việt Nam. Quiz đúng, viết đạt (trừ Tô), hoặc đúng mọi bài tập ngữ pháp được tính. Chỉ xem/nghe và làm đề không tăng số mục đạt. Mỗi 500 XP tăng một cấp người học.</p>
          <a href={href('account', 'profile')}>Điều chỉnh mục tiêu và cấp đang học</a>
        </details>
      </section>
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
