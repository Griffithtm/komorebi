import { AsyncState, Badge, Button, Dialog, Select, Table, TextField } from '../../../shared/ui/index.js'
import { previewStates, scriptOptions, usePreviewPage } from '../model/usePreviewPage.js'
import styles from './PreviewPage.module.css'

const columns = [
  { key: 'kind', label: 'Hệ chữ' },
  { key: 'glyph', label: 'Chữ mẫu' },
]

const exampleRows = scriptOptions.map(({ id, label, glyph }) => ({
  id,
  kind: label,
  glyph: <span lang="ja">{glyph}</span>,
}))

export function PreviewPage({ role }) {
  const {
    script, caption, captionText, state, dialogOpen, feedback, example,
    changeScript, changeCaption, openDialog, closeDialog, selectState, retryPreview, confirmExample,
  } = usePreviewPage()

  return (
    <div className={styles.stack}>
      <section className={styles.hero} aria-labelledby="preview-title">
        <div>
          <p className={styles.eyebrow}>Komorebi · JLPT N5–N4</p>
          <h1 id="preview-title">Giao diện {role.name.toLocaleLowerCase('vi')}</h1>
          <p>{role.description}</p>
        </div>
        <span className={styles.glyph} lang="ja" aria-live="polite">{example.glyph}</span>
      </section>

      <div className={styles.panels}>
        <section className={styles.panel} aria-labelledby="character-demo">
          <h2 id="character-demo">Thử thành phần học tập</h2>
          <div className={styles.controls}>
            <Select id="script" label="Hệ chữ" value={script} onChange={changeScript}>
              {scriptOptions.map(({ id, label }) => (
                <option key={id} value={id}>{label}</option>
              ))}
            </Select>
            <TextField
              id="example-caption"
              label="Ghi chú cho chữ mẫu"
              hint="Tối đa 60 ký tự."
              maxLength={60}
              value={caption}
              onChange={changeCaption}
            />
            <div className={styles.actions}>
              <Button onClick={openDialog}>Xem chữ mẫu</Button>
              <Badge>{example.label}</Badge>
            </div>
            <p className={styles.feedback} role="status">{feedback}</p>
          </div>
        </section>

        <section className={styles.panel} aria-labelledby="state-demo">
          <h2 id="state-demo">Trạng thái màn hình</h2>
          <div className={styles.actions} role="group" aria-label="Chọn trạng thái mẫu">
            {previewStates.map(({ value, label }) => (
              <Button
                key={value}
                variant={state === value ? 'primary' : 'secondary'}
                aria-pressed={state === value}
                onClick={() => selectState(value)}
              >
                {label}
              </Button>
            ))}
          </div>
          <div className={styles.statePreview}>
            <AsyncState
              state={state}
              action={state === 'error' ? (
                <Button variant="text" onClick={retryPreview}>Thử lại</Button>
              ) : state === 'forbidden' ? <a href="/">Về trang chủ</a> : undefined}
              description={state === 'empty' ? 'Chọn một hệ chữ ở phần thử thành phần để xem chữ mẫu.' : undefined}
            />
          </div>
        </section>
      </div>

      <section className={styles.panel} aria-labelledby="character-table">
        <h2 id="character-table">Các hệ chữ</h2>
        <Table caption="Ví dụ theo hệ chữ" columns={columns} rows={exampleRows} />
      </section>

      <Dialog open={dialogOpen} onClose={closeDialog} title="Chữ mẫu" description={example.label}>
        <p lang="ja" className={styles.glyph}>{example.glyph}</p>
        {captionText && <p>{captionText}</p>}
        <div className={styles.actions}>
          <Button variant="secondary" onClick={closeDialog}>Hủy</Button>
          <Button onClick={confirmExample}>Xác nhận đã xem</Button>
        </div>
      </Dialog>
    </div>
  )
}
