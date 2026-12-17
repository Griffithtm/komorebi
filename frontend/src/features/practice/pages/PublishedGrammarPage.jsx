import { useEffect, useRef } from 'react'
import { AsyncState, Badge, Button, Select } from '../../../shared/ui/index.js'
import { reportHref } from '../../dictionary/index.js'
import { LearningText } from '../components/LearningText.jsx'
import { usePublishedGrammar } from '../model/usePublishedGrammar.js'
import { useItemMastery } from '../model/useItemMastery.js'
import { GrammarMastery } from '../components/GrammarMastery.jsx'
import { GrammarExercises } from './GrammarExercises.jsx'
import styles from '../Practice.module.css'

const sourceLabels = { SELF: 'Tự biên soạn', AI_ASSISTED: 'AI hỗ trợ', REFERENCE: 'Tham khảo', TATOEBA: 'Tatoeba' }

export function PublishedGrammarPage({ href, settings }) {
  const model = usePublishedGrammar(settings?.current_level)
  const { list, detail, selected, selection } = model
  const detailHeading = useRef(null)
  const mastery = useItemMastery(detail.data?.id)

  function refreshProgress() {
    mastery.retry()
    list.retry()
  }

  useEffect(() => {
    if (selected) detailHeading.current?.focus()
  }, [selected?.id])

  return (
    <div className={styles.flow + ' ' + styles.grammarPage}>
      <header className={styles.heading}>
        <h1>Gỡ từng nút ngữ pháp</h1>
        <p className={styles.muted}>Xem bài học, làm bài tập và theo dõi hạn ôn.</p>
      </header>
      <section className={styles.stackSmall} aria-label="Danh sách điểm ngữ pháp" aria-busy={list.loading}>
        <div className={styles.grid}>
          <Select label="Cấp độ" value={model.level} onChange={model.changeLevel}><option>N5</option><option>N4</option></Select>
          <Select label="Lọc bài" value={model.status} onChange={model.changeStatus}>
            <option value="">Tất cả</option><option value="DUE">Đến hạn</option><option value="MASTERED">Đã thuộc</option>
          </Select>
        </div>
        {list.loading && <AsyncState state="loading" title="Đang tải ngữ pháp…" />}
        {list.error && <GrammarError error={list.error} href={href} retry={list.retry} />}
        {list.data?.length === 0 && <AsyncState state="empty" title={model.status
          ? 'Không có điểm ngữ pháp phù hợp' : 'Cấp này chưa có điểm ngữ pháp đã đăng'} />}
        {!selection && list.data?.length > 0 && <ul className={styles.catalogGrid}>
          {list.data.map((point) => <li key={point.id} className={styles.panel}>
            <div className={styles.row}>
              <Badge>{point.level} · Bài {point.lesson_no}</Badge>
              {!point.reviewed && <Badge tone="warning">Chưa hậu kiểm</Badge>}
            </div>
            <h2>{point.title}</h2>
            <div><Button variant="secondary" onClick={() => model.changeSelection(point.id)}>Mở bài</Button></div>
          </li>)}
        </ul>}
      </section>
      {selection && <section className={styles.panel} aria-label="Chi tiết điểm ngữ pháp" aria-busy={detail.loading}>
        <div className={styles.headerActions}>
          <h2 ref={detailHeading} tabIndex={-1}>{selected?.title ?? 'Bài ngữ pháp đã chọn'}</h2>
          <Button variant="secondary" onClick={() => model.changeSelection('')}>Về danh sách</Button>
        </div>
        {detail.loading && <AsyncState state="loading" title="Đang tải bài học…" />}
        {detail.error && <GrammarError error={detail.error} href={href} retry={detail.retry} />}
        {detail.data && <>
          <GrammarMastery mastery={mastery} href={href} />
          <GrammarDetail detail={detail.data} showFurigana={settings?.show_furigana} />
          <p><a href={reportHref(href, 'grammar', selected.id, selected.title)}>Báo lỗi điểm ngữ pháp</a></p>
        </>}
      </section>}
      {detail.data && <GrammarExercises key={detail.data.id + ':' + detail.data.version_no}
        id={detail.data.id} version={detail.data.version_no} reload={detail.retry} href={href}
        onSubmitted={refreshProgress} showFurigana={settings?.show_furigana} userId={settings?.user_id} />}
    </div>
  )
}

function GrammarDetail({ detail, showFurigana }) {
  return <>
    <div className={styles.row}>
      <Badge>{detail.level} · Bài {detail.lesson_no}</Badge>
      {!detail.reviewed && <Badge>Chưa hậu kiểm</Badge>}
    </div>
    <div><h3>Cấu trúc</h3><p lang="ja">{detail.structure}</p></div>
    <div><h3>Giải thích</h3><p>{detail.explanation}</p></div>
    <div>
      <h3>Ví dụ</h3>
      {detail.examples.length === 0 && <p>Chưa có ví dụ.</p>}
      {detail.examples.length > 0 && <ul className={styles.list}>
        {detail.examples.map((example) => <li key={example.id}>
          <LearningText text={example.sentence_ja} showFurigana={showFurigana} />
          {example.meaning_vi && <p>{example.meaning_vi}</p>}
          <small>{sourceLabels[example.source]}{example.source_ref && ' · ' + example.source_ref}</small>
        </li>)}
      </ul>}
    </div>
    <p>Nguồn bài học: {sourceLabels[detail.source]}{detail.source_note && ' · ' + detail.source_note}</p>
  </>
}

function GrammarError({ error, href, retry }) {
  if (error.status === 401)
    return <AsyncState state="forbidden" title="Đăng nhập để xem ngữ pháp"
      action={<a href={href('account', 'login', 'guest')}>Đăng nhập</a>} />
  if (error.status === 403) return <AsyncState state="forbidden" />
  return <AsyncState state="error" title="Không thể tải ngữ pháp" description={error.message}
    action={<Button variant="secondary" onClick={retry}>Thử lại</Button>} />
}
