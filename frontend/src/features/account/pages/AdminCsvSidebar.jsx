import { AsyncState, Button, ButtonLink, Dialog, Table } from '../../../shared/ui/index.js'
import { formatVietnamDateTime } from '../../../shared/lib/formatDate.js'
import { buildAdminDeepLink } from '../model/useAdminDashboard.js'
import { downloadCsv } from '../model/csvExport.js'
import styles from './AccountFlow.module.css'

const batchItemColumns = [
  { key: 'target_id', label: 'ID' },
  { key: 'target_label', label: 'Biên tập viên' },
  { key: 'at', label: 'Thời điểm' },
]

function downloadTemplate() {
  downloadCsv(
    'komorebi-content-managers-template.csv',
    ['full_name', 'email', 'temporary_password'],
    [
      ['Biên tập viên Mẫu 1', 'cm.mau1@komorebi.local', 'Komorebi123!'],
      ['Biên tập viên Mẫu 2', 'cm.mau2@komorebi.local', 'Komorebi123!'],
    ],
  )
}

export function AdminCsvSidebar({
  href,
  batches,
  batchFailure,
  selectedBatch,
  onSelectBatch,
  onRefresh,
}) {
  const recentBatches = (batches ?? []).slice(0, 5)

  return (
    <aside className={styles.importSidebar} aria-label="Hướng dẫn và lịch sử nhập">
      <section className={styles.panel}>
        <h2>Quy chuẩn CSV</h2>
        <ul className={styles.rulesList}>
          <li>3 cột: <code>full_name, email, temporary_password</code></li>
          <li>Tối đa 100 dòng mỗi lần nhập (tệp ≤ 1 MB)</li>
          <li>Mật khẩu tối thiểu 8 ký tự, gồm cả chữ và số</li>
        </ul>
        <Button type="button" variant="secondary" onClick={downloadTemplate}>Tải file mẫu (.csv)</Button>
      </section>

      <section className={styles.panel}>
        <div className={styles.toolbar}>
          <h2>Đợt nhập gần đây</h2>
          <Button type="button" variant="text" onClick={onRefresh}>Làm mới</Button>
        </div>

        {batchFailure && <AsyncState state="error" description={batchFailure.message}
          action={<Button variant="secondary" onClick={onRefresh}>Thử lại</Button>} />}
        {!batchFailure && !batches && <AsyncState state="loading" />}
        {!batchFailure && batches && recentBatches.length === 0 && (
          <p className={styles.meta}>Chưa có đợt nhập CSV nào.</p>
        )}
        {!batchFailure && recentBatches.length > 0 && (
          <ul className={styles.historyList}>
            {recentBatches.map((b) => (
              <li key={b.key} className={styles.historyRow}>
                <div>
                  <strong>{b.count} Biên tập viên</strong>
                  <p className={styles.meta}>{formatVietnamDateTime(b.at)}</p>
                </div>
                <Button type="button" variant="text" onClick={() => onSelectBatch(b)}>Xem</Button>
              </li>
            ))}
          </ul>
        )}

        <ButtonLink variant="text" href={buildAdminDeepLink(href, 'audit', { action: 'CREATE_ACCOUNT' })}>
          Xem đầy đủ ở Nhật ký
        </ButtonLink>
      </section>

      <Dialog open={Boolean(selectedBatch)} onClose={() => onSelectBatch(null)}
        title="Chi tiết đợt nhập CSV"
        description={selectedBatch ? `${formatVietnamDateTime(selectedBatch.at)} · ${selectedBatch.actor_name} · ${selectedBatch.count} tài khoản` : ''}>
        {selectedBatch && (
          <div className={styles.tableCompact}>
            <Table caption="Danh sách Biên tập viên trong đợt nhập" columns={batchItemColumns}
              rows={selectedBatch.items.map((item) => ({
                id: item.audit_log_id,
                target_id: `#${item.target_id}`,
                target_label: item.target_label,
                at: formatVietnamDateTime(item.created_at),
              }))} />
          </div>
        )}
        <div className={styles.controls}>
          <Button type="button" variant="secondary" onClick={() => onSelectBatch(null)}>Đóng</Button>
        </div>
      </Dialog>
    </aside>
  )
}
