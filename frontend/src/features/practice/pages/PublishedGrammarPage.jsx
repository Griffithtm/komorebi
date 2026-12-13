import { AsyncState, Badge, Button, Select } from '../../../shared/ui/index.js'
import { Furigana } from '../../../shared/ui/Furigana.jsx'
import { usePublishedGrammar } from '../model/usePublishedGrammar.js'
import { GrammarExercises } from './GrammarExercises.jsx'
import styles from '../Practice.module.css'

const sourceLabels = { SELF: 'Tự biên soạn', AI_ASSISTED: 'AI hỗ trợ', REFERENCE: 'Tham khảo', TATOEBA: 'Tatoeba' }

export function PublishedGrammarPage({ href }) {
  const model = usePublishedGrammar()
  const { list, detail, selected } = model
  return (
    <div className={styles.flow}>
      <header className={styles.heading}>
        <h1>Học ngữ pháp</h1>
        <p className={styles.muted}>Xem bài học, làm bài tập và theo dõi hạn ôn.</p>
      </header>
      <section className={styles.panel} aria-label="Danh sách điểm ngữ pháp" aria-busy={list.loading}>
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
        {list.data?.length > 0 && <Select label="Điểm ngữ pháp" value={selected?.id ?? ''}
          onChange={model.changeSelection}>
          <option value="">Chọn điểm ngữ pháp</option>
          {list.data.map((point) => <option value={point.id} key={point.id}>{point.lesson_no}. {point.title}</option>)}
        </Select>}
      </section>
      {selected && <section className={styles.panel} aria-label="Chi tiết điểm ngữ pháp" aria-busy={detail.loading}>
        {detail.loading && <AsyncState state="loading" title="Đang tải bài học…" />}
        {detail.error && <GrammarError error={detail.error} href={href} retry={detail.retry} />}
        {detail.data && <GrammarDetail detail={detail.data} />}
      </section>}
      {detail.data && <GrammarExercises key={detail.data.id + ':' + detail.data.version_no}
        id={detail.data.id} version={detail.data.version_no} reload={detail.retry} href={href} />}
    </div>
  )
}

function GrammarDetail({ detail }) {
  return <>
    <h2 lang="ja">{detail.title}</h2>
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
          <Furigana text={example.sentence_ja} />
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
