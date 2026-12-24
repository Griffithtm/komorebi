import { useState } from 'react'
import { AsyncState, Button, ButtonLink, Select, Table, TextField } from '../../../shared/ui/index.js'
import { dictionaryTopicsPath, importDictionaryFile, dryRunDictionaryFile, dictionaryImportHistoryPath, dictionaryImportChangesPath, dictionaryExportPath } from '../api/catalogApi.js'
import { useCatalogRequest } from '../model/useCatalogRequest.js'
import { ErrorState } from './PublicDictionaryPage.jsx'
import { formatVietnamDateTime } from '../../../shared/lib/formatDate.js'
import styles from './Dictionary.module.css'

// Content Manager chọn tệp, backend kiểm từng dòng, nhập dòng hợp lệ và trả báo cáo (R-07 đến R-10).
// Không xem trước ở trình duyệt: luật kiểm dòng chỉ nằm ở backend, để hai nơi không lệch nhau.
export function DictionaryImportPage() {
  const topics = useCatalogRequest(dictionaryTopicsPath(''))
  const [state, setState] = useState({})
  const [historyVersion, setHistoryVersion] = useState(0)

  async function submit(event) {
    event.preventDefault()
    if (state.pending) return
    const dryRun = event.nativeEvent.submitter.value === 'dry'
    const form = event.currentTarget
    const file = new FormData(form).get('file')
    if (!file?.size) {
      setState({ error: 'Chọn một tệp CSV hoặc JSON.' })
      return
    }
    // Tệp quá giới hạn bị ASP.NET chặn trước controller, chỉ trả lỗi chung, nên báo rõ ngay tại đây.
    if (file.size > 2 * 1024 * 1024) {
      setState({ error: 'Tệp lớn hơn 2 MB.' })
      return
    }
    setState({ pending: true })
    // Trình duyệt không cho đọc tệp đã bị sửa (ví dụ lưu lại trong Excel) sau khi chọn; phải chọn lại.
    try {
      await file.arrayBuffer()
    } catch {
      form.reset()
      setState({ error: 'Tệp đã được sửa sau khi chọn nên không đọc được. Hãy lưu tệp rồi chọn lại.' })
      return
    }
    try {
      const report = dryRun ? await dryRunDictionaryFile(file) : await importDictionaryFile(file)
      setState({ report, dryRun })
      if (!dryRun) setHistoryVersion((version) => version + 1)
    } catch (error) {
      setState({ error: error.message })
    }
  }

  return (
    <section className={styles.panel}>
      <h2>Nhập kanji và từ từ tệp</h2>
      <p>CSV UTF-8 có dòng tiêu đề, hoặc JSON là mảng object cùng tên cột. Tối đa 2 MB và 2.000 dòng.</p>
      <p className={styles.hint}>
        Bắt buộc: <code>kind</code> (KANJI hoặc WORD), <code>text</code>, <code>level</code> (N5 hoặc N4).
        Cột khác: <code>meaning_vi</code> (nhiều nghĩa cách nhau bằng dấu ;), <code>meaning_en</code>, <code>topic_id</code>;
        kanji: <code>stroke_count, onyomi, kunyomi, han_viet, radical</code>; từ: <code>reading, furigana, part_of_speech</code>.
      </p>
      {topics.data?.items.length > 0 && <p className={styles.hint}>
        Mã chủ đề: {topics.data.items.map((topic) => `${topic.id} (${topic.name} · ${topic.level})`).join(' · ')}
      </p>}
      <form className={styles.form} onSubmit={submit}>
        <TextField type="file" name="file" label="Tệp dữ liệu" accept=".csv,.json,text/csv,application/json" required disabled={state.pending} />
        {state.error && <p role="alert">{state.error}</p>}
        <div>
          <Button type="submit" disabled={state.pending} name="mode" value="dry" variant="secondary">Kiểm thử tệp</Button>{' '}
          <Button type="submit" disabled={state.pending} name="mode" value="import">{state.pending ? 'Đang nhập…' : 'Nhập tệp'}</Button>
        </div>
      </form>
      {state.pending && <AsyncState state="loading" title="Đang kiểm và nhập từng dòng…" />}
      {state.report && <ImportReport report={state.report} dryRun={state.dryRun} />}
      <ImportHistory key={historyVersion} />
      <ExportForm topics={topics} />
    </section>
  )
}

// BR-19: xem các lần nhập và từng trường đã đổi từ lịch sử IMPORT.
function ImportHistory() {
  const history = useCatalogRequest(dictionaryImportHistoryPath)
  const [selected, setSelected] = useState(null)
  const changes = useCatalogRequest(dictionaryImportChangesPath(selected))

  return (
    <div className={styles.form}>
      <h3>Các lần nhập</h3>
      {history.state === 'loading' && <AsyncState state="loading" />}
      {history.state === 'error' && <ErrorState request={history} />}
      {history.state === 'ready' && (history.data.items.length ? <Table caption="Lịch sử nhập tệp" columns={[
        { key: 'imported_at', label: 'Thời gian (giờ Việt Nam)' }, { key: 'imported_by', label: 'Người nhập' },
        { key: 'item_count', label: 'Số mục', numeric: true }, { key: 'field_count', label: 'Số trường', numeric: true },
      ]} rows={history.data.items.map((entry) => ({ ...entry, id: entry.imported_at,
        imported_at: <Button variant="text" onClick={() => setSelected(entry.imported_at)}>{formatVietnamDateTime(entry.imported_at)}</Button>,
      }))} /> : <AsyncState state="empty" title="Chưa có lần nhập nào" />)}
      {changes.state === 'loading' && <AsyncState state="loading" />}
      {changes.state === 'error' && <ErrorState request={changes} />}
      {changes.state === 'ready' && (changes.data.items.length ? <Table caption={'Chi tiết lần nhập ' + formatVietnamDateTime(changes.data.imported_at)} columns={[
        { key: 'item_text', label: 'Mục' }, { key: 'field_name', label: 'Trường' },
        { key: 'old_value', label: 'Cũ' }, { key: 'new_value', label: 'Mới' },
      ]} rows={changes.data.items.map((item, index) => ({ ...item, id: index, item_text: <span lang="ja">{item.item_text}</span> }))} />
        : <AsyncState state="empty" title="Lần nhập này không có thay đổi" />)}
    </div>
  )
}

// BR-19: chọn cấp và chủ đề cùng cấp để tải kanji, từ theo định dạng nhập.
function ExportForm({ topics }) {
  const [level, setLevel] = useState('N5')
  const [topicId, setTopicId] = useState('')

  return (
    <div className={styles.form}>
      <h3>Xuất CSV</h3>
      <Select label="Cấp JLPT" value={level} onChange={(event) => { setLevel(event.target.value); setTopicId('') }}>
        <option>N5</option><option>N4</option>
      </Select>
      {topics.state === 'loading' && <AsyncState state="loading" />}
      {topics.state === 'error' && <ErrorState request={topics} />}
      <Select label="Chủ đề" value={topicId} onChange={(event) => setTopicId(event.target.value)} disabled={topics.state !== 'ready'}>
        <option value="">Tất cả</option>
        {topics.data?.items.filter((topic) => topic.level === level).map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}
      </Select>
      <ButtonLink href={dictionaryExportPath(level, topicId)} download="dictionary.csv">Xuất CSV</ButtonLink>
    </div>
  )
}

function ImportReport({ report, dryRun }) {
  return (
    <>
      <p role="status">{dryRun && 'Chưa ghi gì vào từ điển. '}
        {report.total_rows} dòng · tạo mới {report.created} · cập nhật {report.updated} · {report.failed.length} dòng lỗi bị bỏ qua.
        {report.protected_fields > 0 && ` Giữ nguyên ${report.protected_fields} trường đã sửa tay hoặc nghĩa đã xác nhận.`}
      </p>
      {report.without_topic > 0 && <p>{report.without_topic} mục trong tệp chưa có chủ đề. Gán chủ đề ở màn Chủ đề.</p>}
      {report.new_kanji.length > 0 && <p className={styles.hint}>
        Kanji mới: {report.new_kanji.join(', ')}. Nét chữ chỉ hiện khi máy chứa media có tệp <code>kanjivg/&lt;mã Unicode&gt;.svg</code> của chữ đó.
      </p>}
      {report.failed.length > 0 && <Table caption="Dòng lỗi" columns={[
        { key: 'row', label: 'Dòng trong tệp', numeric: true }, { key: 'message', label: 'Lỗi' },
      ]} rows={report.failed.map((failure) => ({ ...failure, id: failure.row }))} />}
    </>
  )
}
