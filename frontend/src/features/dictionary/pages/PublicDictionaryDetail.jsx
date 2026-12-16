import { useEffect, useRef, useState } from 'react'
import { speakSample, strokeReference, useItemMastery, ItemMastery } from '../../practice/index.js'
import { AsyncState, Badge, Button } from '../../../shared/ui/index.js'
import { dictionaryDetailPath, dictionaryMedia, loadDictionaryStrokes } from '../api/catalogApi.js'
import { reportHref } from '../model/catalog.js'
import { useCatalogRequest } from '../model/useCatalogRequest.js'
import styles from './Dictionary.module.css'

const sourceNames = { TATOEBA: 'Tatoeba', SELF: 'Tự soạn', AI_ASSISTED: 'AI hỗ trợ' }

// Mức thuộc từ API: 1–5 (thuộc khi ≥ 4), 0 = chưa học, null = Guest hoặc nhân viên (không hiện).
export function MasteryBadge({ level }) {
  if (level === null || level === undefined) return null
  return <Badge tone={level >= 4 ? 'success' : 'neutral'}>{level === 0 ? 'Chưa học' : `Mức thuộc ${level}/5`}</Badge>
}

function JapaneseText({ text }) {
  const parts = text.split(/\{([^{}|]+)\|([^{}|]+)\}/u)
  return (
    <span lang="ja">
      {parts.map((part, index) => index % 3 === 0 ? part : index % 3 === 1 && (
        <ruby key={index}>{part}<rt>{parts[index + 1]}</rt></ruby>
      ))}
    </span>
  )
}

function StrokeAnimation({ strokes, viewBox, strokeNumbers, label = 'Thứ tự nét Kanji' }) {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [run, setRun] = useState(0)
  const [numbers, setNumbers] = useState([])
  const panel = useRef(null)
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    setNumbers(strokeNumbers ?? [...panel.current.querySelectorAll('[data-stroke]')].map((path) => {
      const point = path.getPointAtLength(0)
      return { x: point.x, y: Math.max(8, point.y - 4) }
    }))
  }, [strokes, strokeNumbers])

  useEffect(() => {
    if (!playing || reduced) return
    const timer = setTimeout(() => {
      if (step >= strokes.length) setPlaying(false)
      else setStep(step + 1)
    }, 750)
    return () => clearTimeout(timer)
  }, [playing, step, strokes.length, reduced])

  function play() {
    setRun((value) => value + 1)
    if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setStep(1)
      setPlaying(false)
      return
    }
    setStep(1)
    setPlaying(strokes.length > 1)
  }

  return (
    <div className={styles.form}>
      <svg ref={panel} className={styles.strokePanel} width="180" height="180" viewBox={viewBox} aria-label={label} role="img">
        <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          {strokes.map((path, index) => <path key={'base:' + index} data-stroke={index} d={path} className={styles.strokeBase} />)}
          {strokes.slice(0, step).map((path, index) => <path key={run + ':' + index} d={path} pathLength="1"
            className={index === step - 1 && playing ? styles.strokeDrawing : undefined} />)}
        </g>
        <g className={styles.strokeNumbers} aria-label="Số thứ tự nét">
          {numbers.map((point, index) => <text key={index} x={point.x} y={point.y}>{index + 1}</text>)}
        </g>
      </svg>
      <Button variant="secondary" onClick={play}>Xem thứ tự nét</Button>
      {playing && <Button variant="secondary" onClick={() => setPlaying(false)}>Dừng</Button>}
      <Button variant="secondary" disabled={step === 0} onClick={() => { setPlaying(false); setStep(step - 1) }}>Nét trước</Button>
      <Button variant="secondary" disabled={step === strokes.length} onClick={() => { setPlaying(false); setStep(step + 1) }}>Nét tiếp</Button>
      <Button variant="text" onClick={() => { setPlaying(false); setStep(0) }}>Xem lại từ đầu</Button>
      <p className={styles.hint} role="status">{step > 0 ? `Nét ${step}/${strokes.length}` : 'Nét theo KanjiVG'}{reduced && ' · Dùng Nét tiếp để xem từng bước.'}</p>
    </div>
  )
}

export function KanjiStrokes({ entry, label }) {
  const url = strokeReference(entry.item.text, entry.stroke_svg_key) ?? dictionaryMedia(entry.stroke_svg_key)
  const request = useCatalogRequest(url, loadDictionaryStrokes)
  if (request.state === 'idle') return <p className={styles.hint}>Chưa có tệp nét cho chữ này trên ứng dụng.</p>
  if (request.state === 'loading') return <AsyncState state="loading" title="Đang tải nét chữ…" />
  if (request.state === 'error') return <AsyncState state="error" title={request.error.message} action={<Button variant="secondary" onClick={request.retry}>Thử lại</Button>} />
  return <StrokeAnimation {...request.data} label={label} />
}

function WordAudio({ entry }) {
  const [note, setNote] = useState('')
  const url = dictionaryMedia(entry.audio_key)
  if (url) return <audio src={url} preload="none" controls aria-label={'Phát âm ' + entry.item.text} />
  return (
    <div className={styles.row}>
      <Button variant="secondary" onClick={async () => { setNote('Đang tải giọng đọc…'); setNote(await speakSample(entry.item.reading) ? 'Đã phát giọng đọc của thiết bị.' : 'Thiết bị này chưa có giọng đọc tiếng Nhật.') }}>Nghe cách đọc</Button>
      {note && <p className={styles.hint} role="status">{note}</p>}
    </div>
  )
}

// FR-204: mở chi tiết từng chữ theo đúng thứ tự đầu tiên trong từ.
function KanjiParts({ parts, selectEntry }) {
  return <section>
    <h3>Kanji trong từ này</h3>
    {parts.length ? <ul className={styles.list}>{parts.map((part) => <li key={part.id}>
      <button type="button" className={styles.linkButton} onClick={() => selectEntry(part.id)}>
        <span lang="ja">{part.text}</span> · {part.level}{part.meaning_vi && ' · ' + part.meaning_vi}
      </button>
    </li>)}</ul> : <p>Chưa có kanji tương ứng trong từ điển.</p>}
  </section>
}

function DictionaryDetail({ entry, role, href, selectEntry }) {
  const item = entry.item
  const isKanji = item.kind === 'KANJI'
  const kind = isKanji ? 'kanji' : 'word'
  const canPractice = role === 'learner' || role === 'teacher'
  const mastery = useItemMastery(item.id, canPractice)
  return (
    <>
      <div className={styles.row}>
        <Badge>{item.level}</Badge><Badge>{isKanji ? 'Kanji' : 'Từ vựng'}</Badge>
        {entry.topic && <Badge>{entry.topic.name}</Badge>}
        <MasteryBadge level={item.mastery_level} />
        {item.meaning_vi && !item.meaning_vi_verified && <Badge tone="warning">Nghĩa chưa kiểm</Badge>}
      </div>
      <h2><span className={styles.glyph} lang="ja">{item.text}</span></h2>
      {canPractice && <ItemMastery mastery={mastery} href={href} label="Tiến độ mục học"
        errorTitle="Không thể tải tiến độ mục học" />}
      {entry.meanings_vi.length > 0 && <p>{entry.meanings_vi.join(' · ')}</p>}
      {entry.meaning_en && <p lang="en">{entry.meaning_en}</p>}
      {isKanji ? (
        <>
          {entry.onyomi && <p>Âm On <span lang="ja">{entry.onyomi}</span></p>}
          {entry.kunyomi && <p>Âm Kun <span lang="ja">{entry.kunyomi}</span></p>}
          {entry.han_viet && <p>Âm Hán-Việt {entry.han_viet}</p>}
          {entry.radical && <p>Bộ thủ <span lang="ja">{entry.radical}</span></p>}
          {entry.stroke_count && <p>Số nét {entry.stroke_count}</p>}
          <KanjiStrokes entry={entry} />
          {entry.related_words.length > 0 && (
            <>
              <h3>Từ có chữ này</h3>
              <ul className={styles.list}>{entry.related_words.map((word) => (
                <li key={word.id} className={styles.listItem}>
                  <button type="button" className={styles.linkButton} onClick={() => selectEntry(word.id)}><span lang="ja">{word.text}</span>{word.meaning_vi && ` · ${word.meaning_vi}`}</button>
                </li>
              ))}</ul>
            </>
          )}
        </>
      ) : (
        <>
          <KanjiParts parts={entry.kanji_parts} selectEntry={selectEntry} />
          {entry.furigana && <p><JapaneseText text={entry.furigana} /></p>}
          {item.reading && <p>Cách đọc <span lang="ja">{item.reading}</span></p>}
          {entry.part_of_speech && <p>Từ loại {entry.part_of_speech}</p>}
          {item.reading && <WordAudio entry={entry} />}
          {entry.examples.length > 0 && (
            <>
              <h3>Câu ví dụ</h3>
              <ul className={styles.list}>{entry.examples.map((example, index) => (
                <li key={`${example.sentence_ja}-${index}`} className={styles.listItem}>
                  <p><JapaneseText text={example.sentence_ja} /></p>
                  {example.meaning_vi && <p>{example.meaning_vi}</p>}
                  <p className={styles.hint}>{sourceNames[example.source]}{example.source_ref && ` · ${example.source_ref}`}</p>
                </li>
              ))}</ul>
            </>
          )}
        </>
      )}
      <div className={styles.row}>
        {canPractice && <a href={href('practice', 'writing') + '?' + new URLSearchParams(isKanji ? { item_id: item.id } : { kind, item: item.text, level: item.level, preview: '1' })}>Luyện viết</a>}
        {canPractice && <a href={href('practice', 'quiz') + '?' + new URLSearchParams({ type: 'vocabulary',
          mode: isKanji ? 'KANJI_MEANING' : 'WORD_MEANING', item_id: item.id, level: item.level })}>Làm quiz</a>}
        {canPractice && <a href={reportHref(href, kind, item.id, item.text)}>Báo lỗi nội dung</a>}
      </div>
    </>
  )
}

export function PublicDictionaryDetail({ id, role, href, selectEntry }) {
  const request = useCatalogRequest(dictionaryDetailPath(id))
  return (
    <article className={styles.panel} aria-label="Chi tiết mục từ">
      {request.state === 'idle' && <AsyncState state="empty" title="Chọn một mục từ để xem chi tiết" />}
      {request.state === 'loading' && <AsyncState state="loading" title="Đang tải mục từ…" />}
      {/* Guest mở chi tiết từ vựng nhận 401 (BR-11): mời đăng nhập thay vì cho thử lại mãi */}
      {request.state === 'error' && request.error.status === 401 && <AsyncState state="forbidden" title="Đăng nhập để xem chi tiết từ vựng" action={<a href={href('account', 'login', 'guest')}>Đăng nhập</a>} />}
      {request.state === 'error' && request.error.status !== 401 && <AsyncState state="error" title={request.error.message} action={request.error.status !== 404 && <Button variant="secondary" onClick={request.retry}>Thử lại</Button>} />}
      {request.state === 'ready' && <DictionaryDetail key={id} entry={request.data} role={role} href={href} selectEntry={selectEntry} />}
    </article>
  )
}
