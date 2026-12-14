import { useState } from 'react'
import { AsyncState, Button, Table, TextField } from '../../../shared/ui/index.js'
import { dictionaryTopicsPath, importDictionaryFile } from '../api/catalogApi.js'
import { useCatalogRequest } from '../model/useCatalogRequest.js'
import styles from './Dictionary.module.css'

// Content Manager chọn tệp, backend kiểm từng dòng, nhập dòng hợp lệ và trả báo cáo (R-07 đến R-10).
// Không xem trước ở trình duyệt: luật kiểm dòng chỉ nằm ở backend, để hai nơi không lệch nhau.
export function DictionaryImportPage() {
  const topics = useCatalogRequest(dictionaryTopicsPath(''))
  const [state, setState] = useState({})

  async function submit(event) {
    event.preventDefault()
    if (state.pending) return
    const file = new FormData(event.currentTarget).get('file')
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
    try {
      setState({ report: await importDictionaryFile(file) })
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
        <div><Button type="submit" disabled={state.pending}>{state.pending ? 'Đang nhập…' : 'Nhập tệp'}</Button></div>
      </form>
      {state.pending && <AsyncState state="loading" title="Đang kiểm và nhập từng dòng…" />}
      {state.report && <ImportReport report={state.report} />}
    </section>
  )
}

function ImportReport({ report }) {
  return (
    <>
      <p role="status">
        {report.total_rows} dòng · tạo mới {report.created} · cập nhật {report.updated} · {report.failed.length} dòng lỗi bị bỏ qua.
        {report.protected_fields > 0 && ` Giữ nguyên ${report.protected_fields} trường đã sửa tay hoặc nghĩa đã xác nhận.`}
      </p>
      {report.without_topic > 0 && <p>{report.without_topic} mục trong tệp chưa có chủ đề. Gán chủ đề ở màn Chủ đề.</p>}
      {report.new_kanji.length > 0 && <p className={styles.hint}>
        Kanji mới: {report.new_kanji.join(', ')}. Nét chữ chỉ hiện khi máy chứa media có tệp <code>kanjivg/&lt;mã Unicode&gt;.svg</code> của chữ đó.
      </p>}
      {report.failed.length > 0 && <Table caption="Dòng lỗi" columns={[
        { key: 'row', label: 'Dòng', numeric: true }, { key: 'message', label: 'Lỗi' },
      ]} rows={report.failed.map((failure) => ({ ...failure, id: failure.row }))} />}
    </>
  )
}
