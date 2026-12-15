import { useEffect, useRef, useState } from 'react'
import { AsyncState, Badge, Button, ButtonLink, Dialog } from '../../../shared/ui/index.js'
import { ItemStrokes } from '../../dictionary/index.js'
import { AudioCue } from '../components/AudioCue.jsx'
import { kanaFilters, kanaScripts } from '../model/kanaGrid.js'
import { usePublicKana } from '../model/usePublicKana.js'
import { practiceHref } from '../model/paths.js'
import styles from '../Practice.module.css'
import grid from './PublicKanaPage.module.css'

function KanaMastery({ mastery, href }) {
  const region = useRef(null)
  const { loading, data, error, retry } = mastery
  if (!loading && !data && !error) return null
  const status = error?.status
  const title = status === 401 ? 'Đăng nhập để xem mức thuộc' :
    status === 403 ? 'Bạn không có quyền xem mức thuộc' :
      status === 404 ? 'Chữ này không có mức thuộc khả dụng' :
        status === 503 ? 'Dịch vụ mức thuộc tạm thời không khả dụng' : 'Không thể tải mức thuộc'

  return <section ref={region} tabIndex={-1} aria-label="Mức thuộc" aria-busy={loading}>
    {loading ? <AsyncState state="loading" title="Đang tải mức thuộc…" /> :
      data ? <div role="status" aria-live="polite" aria-atomic="true"><Badge>Mức thuộc {data.mastery_level}/5</Badge></div> :
        <AsyncState state={status === 401 || status === 403 ? 'forbidden' : status === 404 ? 'empty' : 'error'}
          title={title} description={error.message}
          action={status === 401 ? <ButtonLink variant="secondary" href={href('account', 'login', 'guest')}>Đăng nhập</ButtonLink> :
            status !== 403 && status !== 404 && <Button variant="secondary" onClick={() => {
              region.current?.focus()
              retry()
            }}>Thử lại mức thuộc</Button>} />}
  </section>
}

function KanaDetail({ model, href, settings }) {
  const { item, group, mastery, script } = model

  return (
    <>
      <span lang="ja" className={styles.glyph}>{item.glyph}</span>
      <p>{script === 'KATAKANA' ? 'Katakana' : 'Hiragana'} · Romaji <strong>{item.romaji}</strong></p>
      <div className={styles.row}>
        <AudioCue key={item.id} item={item} enabled={settings?.sound_enabled} />
      </div>
      <KanaMastery key={item.id} mastery={mastery} href={href} />
      {item.strokeSvgKey ? <ItemStrokes key={'strokes:' + item.id} label={'Thứ tự nét ' + (script === 'KATAKANA' ? 'Katakana ' : 'Hiragana ') + item.glyph}
        entry={{ item: { text: item.glyph }, stroke_svg_key: item.strokeSvgKey }} />
        : <p>{group === 'COMBO' ? 'Âm ghép không có mẫu nét riêng.' : 'Mẫu nét chưa có cho chữ này.'}</p>}
      {group !== 'COMBO' && <a className={styles.secondaryLink} href={href('practice', 'writing') + '?' +
        new URLSearchParams({ item_id: item.id })}>Luyện viết chữ này</a>}
    </>
  )
}

export function PublicKanaPage({ role, href, settings }) {
  const model = usePublicKana(role === 'guest')
  const [detail, setDetail] = useState(null)
  const detailHeading = useRef(null)
  const tile = useRef(null)
  const hasDetail = detail?.id === model.item?.id && Boolean(detail)

  useEffect(() => {
    if (detail?.mode === 'inline') detailHeading.current?.focus()
  }, [detail])

  function openDetail(event, id) {
    tile.current = event.currentTarget
    model.select(id)
    setDetail({ id, mode: globalThis.matchMedia?.('(max-width: 767px)')?.matches ? 'dialog' : 'inline' })
  }

  function closeDetail() {
    setDetail(null)
    tile.current?.focus()
  }

  return (
    <div className={styles.flow}>
      <header className={styles.headerActions}>
        <div className={styles.heading}>
          <h1>Bảng chữ Kana</h1>
          <p className={styles.muted}>Từng hàng chữ, từng khởi đầu. Bạn có thể học theo bất kỳ thứ tự nào.</p>
        </div>
        <a className={styles.secondaryLink} href={role === 'guest' ? href('account', 'login', 'guest') :
          practiceHref(href, 'quiz', { type: 'kana', script: model.script })}>
          {role === 'guest' ? 'Đăng nhập để làm quiz' : 'Quiz Kana'}
        </a>
      </header>
      <div className={styles.row} role="group" aria-label="Bảng chữ">
        {kanaScripts.map(({ value, label }) => <Button key={value} variant={model.script === value ? 'primary' : 'secondary'}
          aria-pressed={model.script === value} onClick={() => { setDetail(null); model.changeScript(value) }}>{label}</Button>)}
      </div>
      <section className={styles.panel} aria-label="Danh sách chữ Kana" aria-busy={model.loading}>
        <div className={styles.row} role="group" aria-label="Nhóm âm">
          {kanaFilters.map(({ value, label }) => <Button key={value} variant={model.group === value ? 'primary' : 'text'}
            aria-pressed={model.group === value} onClick={() => { setDetail(null); model.changeGroup(value) }}>{label}</Button>)}
        </div>
        <div className={grid.table}>
          {model.loading ? <AsyncState state="loading" title="Đang tải bảng Kana…" /> :
            model.error ? <AsyncState state="error" title="Không thể tải bảng Kana" description={model.error.message ?? model.error}
              action={<Button variant="secondary" onClick={model.retry}>Thử lại</Button>} /> :
              model.rows.length === 0 ? <AsyncState state="empty" title="Nhóm này chưa có chữ" /> :
                model.rows.map(({ number, cells }) => (
                  <div key={number} className={grid.row} role="group" aria-label={'Hàng ' + number}>
                    {cells.map((entry, col) => entry ? (
                      <button key={entry.id} type="button" className={grid.tile} aria-pressed={detail?.id === entry.id}
                        onClick={(event) => openDetail(event, entry.id)}>
                        <span lang="ja" className={grid.letter}>{entry.glyph}</span>
                        <span className={grid.reading}>{entry.romaji}</span>
                      </button>
                    ) : <span key={'empty-' + col} aria-hidden="true" />)}
                  </div>
                ))}
        </div>
      </section>
      {hasDetail && detail.mode === 'inline' && <section className={styles.panel} aria-labelledby="kana-detail-title">
        <div className={styles.headerActions}>
          <h2 id="kana-detail-title" tabIndex={-1} ref={detailHeading}>Chi tiết chữ Kana</h2>
          <Button variant="text" onClick={closeDetail}>Về bảng chữ</Button>
        </div>
        <KanaDetail model={model} href={href} settings={settings} />
      </section>}
      <Dialog open={hasDetail && detail.mode === 'dialog'} onClose={closeDetail} title="Chi tiết chữ Kana">
        {hasDetail && detail.mode === 'dialog' && <>
          <KanaDetail model={model} href={href} settings={settings} />
          <div className={grid.close}><Button variant="secondary" onClick={closeDetail}>Về bảng chữ</Button></div>
        </>}
      </Dialog>
    </div>
  )
}
