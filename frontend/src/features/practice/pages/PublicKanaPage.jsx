import { AsyncState, Badge, Button, Select } from '../../../shared/ui/index.js'
import { AudioCue } from '../components/AudioCue.jsx'
import { kanaFilters, kanaScripts } from '../model/kanaGrid.js'
import { usePublicKana } from '../model/usePublicKana.js'
import { strokeReference } from '../model/usePracticePage.js'
import styles from '../Practice.module.css'
import grid from './PublicKanaPage.module.css'

export function PublicKanaPage({ role, href }) {
  const model = usePublicKana(role === 'guest')
  const { item } = model
  const stroke = item?.strokeSvgKey ? strokeReference(item.glyph, item.strokeSvgKey) : undefined

  return (
    <div className={styles.flow}>
      <header className={styles.heading}>
        <h1>Bảng kana</h1>
        <p className={styles.muted}>Chọn bảng chữ và nhóm âm để học cách đọc và xem nét viết.</p>
      </header>
      <div className={styles.grid}>
        <section className={styles.panel} aria-label="Danh sách chữ Kana" aria-busy={model.loading}>
          <div className={styles.grid}>
            <Select label="Bảng chữ" value={model.script} onChange={model.changeScript}>
              {kanaScripts.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </Select>
            <Select label="Nhóm âm" value={model.group} onChange={model.changeGroup}>
              {kanaFilters.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </Select>
          </div>
          {model.loading ? <AsyncState state="loading" title="Đang tải bảng Kana…" /> :
            model.error ? <AsyncState state="error" title="Không thể tải bảng Kana" description={model.error}
              action={<Button variant="secondary" onClick={model.retry}>Thử lại</Button>} /> :
              model.rows.length === 0 ? <AsyncState state="empty" title="Nhóm này chưa có chữ" /> :
                model.rows.map(({ number, cells }) => (
                  <div key={number} className={grid.row} role="group" aria-label={'Hàng ' + number}>
                    {cells.map((entry, col) => entry ? (
                      <Button key={entry.id} variant={entry.id === item?.id ? 'primary' : 'secondary'}
                        aria-pressed={entry.id === item?.id} aria-label={entry.glyph + ' · ' + entry.romaji}
                        onClick={() => model.select(entry.id)}><span lang="ja">{entry.glyph}</span></Button>
                    ) : <span key={'empty-' + col} aria-hidden="true" />)}
                  </div>
                ))}
        </section>
        {item && <section className={styles.panel} aria-label="Chi tiết chữ Kana">
          <h2>Chi tiết chữ</h2>
          <span lang="ja" className={styles.glyph}>{item.glyph}</span>
          <p>Romaji <strong>{item.romaji}</strong></p>
          <AudioCue key={item.id} item={item} />
          {model.mastery !== null && <Badge>Mức thuộc {model.mastery}/5</Badge>}
          {stroke ? <img src={stroke} className={styles.board} alt={'Thứ tự nét của ' + item.glyph} />
            : <p>{model.group === 'COMBO' ? 'Âm ghép không có mẫu nét riêng.' : 'Mẫu nét chưa có cho chữ này.'}</p>}
          {model.group !== 'COMBO' && <a className={styles.links} href={href('practice', 'writing') + '?' +
            new URLSearchParams({ item: item.glyph, script: model.script.toLowerCase() })}>Luyện viết chữ này</a>}
        </section>}
      </div>
    </div>
  )
}
