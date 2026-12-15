import { AsyncState, Table } from '../../../shared/ui/index.js'
import { dictionaryDashboardPath, dictionaryMyChangesPath, dictionaryTakenDownPath } from '../api/catalogApi.js'
import { dashboardCards, dictionaryEditorHref } from '../model/dashboard.js'
import { itemChangeLabels } from '../model/itemChanges.js'
import { useCatalogRequest } from '../model/useCatalogRequest.js'
import { ErrorState } from './PublicDictionaryPage.jsx'
import styles from './Dictionary.module.css'

const formatTime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' })
const sections = { VOCABULARY: 'Từ vựng', GRAMMAR_READING: 'Ngữ pháp và đọc', LISTENING: 'Nghe' }

// FR-807: tổng quan là điểm vào biên tập, chia chủ đề và xử lý báo lỗi.
export function DictionaryDashboardPage({ href }) {
  const dashboard = useCatalogRequest(dictionaryDashboardPath)
  const changes = useCatalogRequest(dictionaryMyChangesPath)
  const takenDown = useCatalogRequest(dictionaryTakenDownPath)
  return <div className={styles.flow}>
    <section className={styles.panel}>
      <h2>Việc cần biên tập</h2>
      {dashboard.state === 'loading' && <AsyncState state="loading" />}
      {dashboard.state === 'error' && <ErrorState request={dashboard} />}
      {dashboard.state === 'ready' && <>
        <ul className={styles.resultGrid}>{dashboardCards(dashboard.data, href).map((card) => <li key={card.href} className={styles.resultCard}>
          <a href={card.href}>{card.label}: <strong>{card.count}</strong></a>
        </li>)}</ul>
        <Table caption="Số câu hỏi theo cấp và phần" columns={[
          { key: 'level', label: 'Cấp' }, { key: 'section', label: 'Phần' }, { key: 'item_count', label: 'Số câu hỏi' },
        ]} rows={dashboard.data.questions.map((row) => ({ ...row, id: row.level + row.section, section: sections[row.section] }))} />
      </>}
    </section>
    <section className={styles.panel}>
      <h2>Thay đổi gần đây của tôi</h2>
      {changes.state === 'loading' && <AsyncState state="loading" />}
      {changes.state === 'error' && <ErrorState request={changes} />}
      {changes.state === 'ready' && (changes.data.items.length ? <Table caption="20 thay đổi gần nhất" columns={[
        { key: 'item_text', label: 'Mục từ' }, { key: 'field_name', label: 'Trường' }, { key: 'old_value', label: 'Trước' },
        { key: 'new_value', label: 'Sau' }, { key: 'source', label: 'Nguồn' }, { key: 'changed_at', label: 'Thời điểm' },
      ]} rows={changes.data.items.map((row) => ({ ...row,
        field_name: itemChangeLabels[row.field_name],
        item_text: <a href={dictionaryEditorHref(href, row.item_id)}><span lang="ja">{row.item_text}</span></a>,
        source: row.source === 'IMPORT' ? 'Nhập tệp' : 'Sửa tay', changed_at: formatTime.format(new Date(row.changed_at)),
      }))} /> : <AsyncState state="empty" title="Bạn chưa có thay đổi nào" />)}
    </section>
    <section className={styles.panel}>
      <h2>Nội dung của tôi bị gỡ</h2>
      {takenDown.state === 'loading' && <AsyncState state="loading" />}
      {takenDown.state === 'error' && <ErrorState request={takenDown} />}
      {takenDown.state === 'ready' && (takenDown.data.items.length ? <Table caption="20 thông báo bị gỡ gần nhất" columns={[
        { key: 'message', label: 'Thông báo' }, { key: 'created_at', label: 'Thời điểm' },
      ]} rows={takenDown.data.items.map((row) => ({ ...row, created_at: formatTime.format(new Date(row.created_at)) }))} />
        : <AsyncState state="empty" title="Chưa có thông báo nội dung bị gỡ" />)}
    </section>
  </div>
}
