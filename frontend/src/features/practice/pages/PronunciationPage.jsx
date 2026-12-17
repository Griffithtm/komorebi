import { useEffect, useRef, useState } from 'react'
import { AsyncState, Button, Select, TextField } from '../../../shared/ui/index.js'
import { dictionaryMedia } from '../../dictionary/index.js'
import { AudioCue } from '../components/AudioCue.jsx'
import { usePronunciation } from '../model/usePronunciation.js'
import { usePublicKana } from '../model/usePublicKana.js'
import styles from '../Practice.module.css'

function KanaSounds() {
  const model = usePublicKana(true)
  return <section className={styles.stackSmall}>
    <Select label="Bảng chữ" value={model.script} onChange={(event) => model.changeScript(event.target.value)}>
      <option value="HIRAGANA">Hiragana</option><option value="KATAKANA">Katakana</option>
    </Select>
    <Select label="Nhóm âm" value={model.group} onChange={(event) => model.changeGroup(event.target.value)}>
      <option value="BASIC">Âm cơ bản</option><option value="VOICED">Âm có dấu</option><option value="COMBO">Âm ghép</option>
    </Select>
    {model.loading ? <AsyncState state="loading" /> : model.error ? <AsyncState state="error" description={model.error.message}
      action={<Button onClick={model.retry}>Thử lại</Button>} /> : <div className={styles.grid}>
      {model.rows.flatMap((row) => row.cells.filter(Boolean)).map((item) => <section key={item.id} className={styles.panel}>
        <h2 lang="ja">{item.glyph}</h2><p>{item.romaji}</p><AudioCue item={item} />
      </section>)}
      {!model.rows.length && <AsyncState state="empty" title="Chưa có học liệu trong nhóm này" />}
    </div>}
  </section>
}

function WordSounds({ currentLevel }) {
  const model = usePronunciation(currentLevel)
  const detail = model.detail
  const sampleHeading = useRef(null)
  useEffect(() => { sampleHeading.current?.focus() }, [detail?.data?.item.id])
  return <>
    <form className={styles.row} onSubmit={model.search}>
      <Select name="level" label="Cấp JLPT" defaultValue={model.filters.level}><option>N5</option><option>N4</option></Select>
      <TextField name="q" label="Tìm từ để luyện nghe" maxLength={100} />
      <Button type="submit">Tìm học liệu</Button>
    </form>
    {!model.result ? <AsyncState state="loading" /> : model.result.error ? <AsyncState state="error" description={model.result.error.message}
      action={<Button onClick={model.retry}>Thử lại</Button>} /> : <>
      {!model.result.data.items.length && <AsyncState state="empty" title="Không có từ phù hợp trong kho học liệu" />}
      <div className={styles.grid}>{model.result.data.items.map((item) => <section key={item.id} className={styles.panel}>
        <h2 lang="ja">{item.text}</h2><p lang="ja">{item.reading}</p><p>{item.meaning_vi}</p>
        <Button variant="secondary" aria-pressed={model.selected === item.id} onClick={() => model.select(item.id)}>Luyện phát âm từ này</Button>
      </section>)}</div>
      <div className={styles.row}>
        <Button variant="secondary" disabled={!model.filters.offset} onClick={() => model.page(-1)}>Trang trước</Button>
        <span>Trang {model.filters.offset / 12 + 1}</span>
        <Button variant="secondary" disabled={!model.result.data.has_more} onClick={() => model.page(1)}>Trang sau</Button>
      </div>
    </>}
    {model.selected && <section className={styles.panel} aria-label="Mẫu phát âm đã chọn">
      {!detail ? <AsyncState state="loading" /> : detail.error ? <AsyncState state="error" description={detail.error.message}
        action={<Button onClick={model.retry}>Thử lại</Button>} /> : <>
        <h2 ref={sampleHeading} tabIndex={-1} lang="ja">{detail.data.item.text}</h2><p lang="ja">{detail.data.item.reading}</p>
        <AudioCue key={model.selected} item={{ kind: 'word', glyph: detail.data.item.text, speechText: detail.data.item.reading }} audioUrl={dictionaryMedia(detail.data.audio_key)} />
        <p className={styles.muted}>Nghe mẫu, đọc lại và chú ý trường âm, âm ngắt っ, âm mũi ん. Nếu chưa có tệp mẫu, dùng giọng Nhật của thiết bị.</p>
      </>}
    </section>}
  </>
}

export function PronunciationPage({ settings } = {}) {
  const [kind, setKind] = useState('word')
  return <div className={styles.flow}>
    <header className={styles.heading}><h1>Luyện phát âm</h1>
      <p>Chọn học liệu từ kho từ vựng hoặc bảng Kana. Nội dung cập nhật theo dữ liệu học tập.</p></header>
    <Select label="Nội dung phát âm" value={kind} onChange={(event) => setKind(event.target.value)}>
      <option value="word">Từ vựng</option><option value="kana">Kana</option>
    </Select>
    {kind === 'word' ? <WordSounds currentLevel={settings?.current_level} /> : <KanaSounds />}
  </div>
}
