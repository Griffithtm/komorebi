import { useEffect, useRef, useState } from 'react'
import { AsyncState, Badge, Button, Dialog, Select, TextField } from '../../../shared/ui/index.js'
import { Furigana } from '../../../shared/ui/Furigana.jsx'
import { useAuthoring } from '../model/useAuthoring.js'
import { readWorkbook, templateWorkbook, grammarFromWorkbook, bankFromWorkbook } from '../model/authoringExcel.js'
import { chooseRandomQuestions } from '../model/randomQuestions.js'
import styles from './ExamsFlowPage.module.css'

const sections = [
  { code: 'VOCABULARY', name: 'Từ vựng', minutes: 8 },
  { code: 'GRAMMAR_READING', name: 'Ngữ pháp và đọc hiểu', minutes: 12 },
  { code: 'LISTENING', name: 'Nghe', minutes: 10 },
]
const fullStructure = {
  N5: { VOCABULARY: [21, 20], GRAMMAR_READING: [22, 40], LISTENING: [24, 30] },
  N4: { VOCABULARY: [28, 25], GRAMMAR_READING: [29, 55], LISTENING: [28, 35] },
}
const statuses = { DRAFT: 'Nháp', PUBLISHED: 'Đã đăng', HIDDEN: 'Đã gỡ', ARCHIVED: 'Đã lưu trữ' }
const sources = [
  ['SELF', 'Tự biên soạn'], ['AI_ASSISTED', 'AI hỗ trợ'], ['REFERENCE', 'Tham khảo'],
]

export function AuthoringPages({ screen, href }) {
  const model = useAuthoring(screen)
  const notice = useRef(null)
  const title = screen === 'grammar-editor' ? 'Soạn ngữ pháp'
    : screen === 'question-bank' ? 'Ngân hàng câu hỏi' : 'Soạn đề JLPT'
  useEffect(() => {
    if (!model.message || !notice.current) return
    notice.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    notice.current.focus({ preventScroll: true })
  }, [model.message])
  if (!model.data) {
    if (model.loadError) return <AsyncState state={model.loadError.status === 401 || model.loadError.status === 403 ? 'forbidden' : 'error'}
      title={model.loadError.status === 401 ? 'Đăng nhập để soạn nội dung' : model.loadError.status === 403 ? 'Chỉ Content Manager được soạn nội dung' : 'Không thể tải dữ liệu soạn nội dung'}
      description={model.loadError.message}
      action={model.loadError.status === 401
        ? <a href={href('account', 'login', 'guest')}>Đăng nhập</a>
        : model.loadError.status === 403 ? <a href={href()}>Về trang chủ</a>
          : <Button variant="secondary" onClick={model.refresh}>Thử lại</Button>} />
    return <AsyncState state="loading" title="Đang tải dữ liệu soạn nội dung…" />
  }
  const Page = screen === 'grammar-editor' ? GrammarEditor
    : screen === 'question-bank' ? QuestionBank : ExamEditor
  return <div className={styles.shell + ' ' + styles.authoring}>
    <header className={styles.heading}>
      <h1>{title}</h1>
      <p>{screen === 'grammar-editor' ? 'Quản lý điểm ngữ pháp và lịch sử phiên bản.'
        : screen === 'question-bank' ? 'Soạn câu hỏi và nhóm nội dung dùng chung.' : 'Tạo và quản lý đề từ ngân hàng câu hỏi.'}</p>
    </header>
    {model.message && <p ref={notice} tabIndex={-1} className={model.message.success ? styles.noticeSuccess : styles.noticeError}
      role={model.message.success ? 'status' : 'alert'}>
      <strong>{model.message.success ? 'Thành công' : 'Chưa hoàn tất'}</strong> · {model.message.text}
    </p>}
    <Page model={model} href={href} />
  </div>
}

function GrammarEditor({ model, href }) {
  const [action, setAction] = useState(null)
  const point = model.grammar
  const versions = point?.versions ?? []
  const draft = versions.find(({ status }) => status === 'DRAFT')
  const initialExamples = draft?.examples ?? []
  const initialExercises = draft?.exercises ?? []
  const key = model.grammarId + ':' + (draft?.version_no ?? 'new')
  return <>
    <section className={styles.panel}>
      <h2>Điểm ngữ pháp và phiên bản</h2>
      <Select label="Điểm ngữ pháp" value={model.grammarId} onChange={(event) => model.selectGrammar(event.target.value)} disabled={model.busy}>
        <option value="">Soạn điểm mới</option>
        {model.data.grammar.map((item) => <option value={item.id} key={item.id}>{item.point_code} · {item.title}</option>)}
      </Select>
      {model.grammarError && <AsyncState
        state={model.grammarError.status === 401 || model.grammarError.status === 403 ? 'forbidden' : 'error'}
        title={model.grammarError.status === 401 ? 'Đăng nhập để xem nội dung' : model.grammarError.status === 403 ? 'Bạn không có quyền xem nội dung này' : 'Không thể tải điểm ngữ pháp'}
        description={model.grammarError.message}
        action={model.grammarError.status === 401
          ? <a href={href('account', 'login', 'guest')}>Đăng nhập</a>
          : model.grammarError.status === 403
            ? <a href={href()}>Về trang chủ</a>
          : <Button variant="secondary" onClick={model.refresh}>Thử lại</Button>} />}
      {!model.data.grammar.length && <AsyncState state="empty" title="Chưa có điểm ngữ pháp" description="Tạo điểm và bản nháp đầu tiên." />}
      {point && <div>
        <p>{point.point_code} · {point.title} · {point.level} · Bài {point.lesson_no}</p>
        {versions.map((version) => <article className={styles.entry} key={version.version_no}>
          <div className={styles.row}><Badge>{statuses[version.status]}</Badge><span>Phiên bản {version.version_no}</span></div>
          <details>
            <summary>Xem nội dung phiên bản {version.version_no}</summary>
            <p><strong>Cấu trúc</strong><br />{version.structure}</p>
            <p><strong>Giải thích</strong><br />{version.explanation}</p>
            {version.source_note && <p><strong>Ghi chú nguồn</strong><br />{version.source_note}</p>}
            <h4>Ví dụ</h4>
            {version.examples.map((example) => <div key={example.id}>
              <p><Furigana text={example.sentence_ja} /></p>
              {example.meaning_vi && <p>{example.meaning_vi}</p>}
            </div>)}
            <h4>Bài tập</h4>
            {version.exercises.map((exercise, index) => <div key={exercise.id}>
              <p><strong>{index + 1}. {exercise.type === 'STAR_ORDER' ? 'Sắp xếp thành phần' : 'Chọn đáp án'}</strong></p>
              <p><Furigana text={exercise.prompt} /></p>
              <ul>{exercise.options.map((option) => <li key={option.option_no}>
                <Furigana text={option.content} />{option.is_correct && ' · Đáp án đúng'}
              </li>)}</ul>
              {exercise.explanation && <p>Giải thích: {exercise.explanation}</p>}
            </div>)}
          </details>
          {version.status !== 'ARCHIVED' && <div className={styles.row}>
            {version.status === 'DRAFT' && <>
              <Button disabled={model.busy} onClick={() => setAction({ type: 'publish-version', version })}>Đăng phiên bản</Button>
              <Button variant="danger" disabled={model.busy} onClick={() => setAction({ type: 'delete-version', version })}>Xóa bản nháp</Button>
            </>}
            {version.status === 'PUBLISHED' && <Button variant="secondary" disabled={model.busy}
              onClick={() => setAction({ type: 'archive-version', version })}>Lưu trữ phiên bản</Button>}
          </div>}
        </article>)}
      </div>}
    </section>
    <section className={styles.panel}>
      <h2>{!model.grammarId ? 'Tạo điểm và bản nháp đầu tiên' : draft ? 'Sửa bản nháp' : 'Tạo phiên bản nháp mới'}</h2>
      {!point && model.grammarId && <AsyncState state="loading" title="Đang tải điểm ngữ pháp…" />}
      {(!model.grammarId || point) && <GrammarVersionForm key={key} point={point} version={draft} grammar={model.data.grammar}
        busy={model.busy} save={(payload) => {
          if (!point) return model.createGrammarPoint(payload)
          return draft
            ? model.updateGrammarVersion({ versionNo: draft.version_no, body: payload.initial_version ?? payload })
            : model.createGrammarVersion(payload.initial_version ?? payload)
        }} />}
    </section>
    <ConfirmAction action={action} busy={model.busy} cancel={() => setAction(null)} confirm={async () => {
      const { version, type } = action
      await (type === 'delete-version' ? model.deleteGrammarVersion(version.version_no)
        : type === 'publish-version' ? model.publishGrammarVersion(version.version_no)
          : model.archiveGrammarVersion(version.version_no))
      setAction(null)
    }} />
  </>
}

function ExcelImport({ kind, busy, onApply }) {
  const [rows, setRows] = useState([])
  const [selected, setSelected] = useState('0')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const request = useRef(0)
  function download() {
    const url = URL.createObjectURL(templateWorkbook(kind))
    const link = document.createElement('a')
    link.href = url
    link.download = 'bf04-' + kind + '.xlsx'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  async function load(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const id = ++request.current
    setRows([])
    setMessage('')
    setSelected('0')
    setLoading(true)
    try {
      const sheets = await readWorkbook(file)
      const result = kind === 'grammar' ? [grammarFromWorkbook(sheets)] : bankFromWorkbook(sheets)
      if (id === request.current) { setRows(result); setMessage('Đã đọc ' + result.length + ' mục. Chọn mục để điền form.') }
    } catch (error) {
      if (id === request.current) setMessage(error.message || 'Không đọc được Excel.')
    } finally { if (id === request.current) setLoading(false) }
  }
  return <section className={styles.panel}>
    <h2>Nhập Excel</h2>
    <p>Tải mẫu, điền dữ liệu rồi chọn tệp .xlsx. Nội dung chỉ được điền vào form.</p>
    <Button type="button" variant="secondary" disabled={busy} onClick={download}>Tải file mẫu .xlsx</Button>
    <label>Chọn file Excel <input type="file" accept=".xlsx" disabled={busy} onChange={load} /></label>
    {loading && <p role="status">Đang đọc Excel…</p>}
    {message && <p role="status">{message}</p>}
    {rows.length > 0 && <>
      <Select label="Mục cần điền" value={selected} onChange={(event) => setSelected(event.target.value)}>
        {rows.map((row, index) => <option key={index} value={String(index)}>{row.label ?? row.title}</option>)}
      </Select>
      <Button type="button" disabled={busy} onClick={() => {
        if (window.confirm('Thay nội dung form hiện tại bằng dữ liệu Excel?')) {
          try { onApply(rows[Number(selected)]); setMessage('Đã điền form. Kiểm tra rồi lưu nháp hoặc lưu nội dung.') }
          catch (error) { setMessage(error.message) }
        }
      }}>Điền vào form</Button>
    </>}
  </section>
}

function GrammarVersionForm(props) {
  const [imported, setImported] = useState(null)
  const [revision, setRevision] = useState(0)
  return <>
    <ExcelImport kind="grammar" busy={props.busy} onApply={(row) => {
      if (props.point && row.point_code !== props.point.point_code) throw new Error('Mã điểm Excel phải khớp điểm ngữ pháp đang chọn.')
      setImported(row)
      setRevision((n) => n + 1)
    }} />
    <GrammarFields key={revision} {...props} initial={imported} />
  </>
}

function GrammarFields({ point, version, busy, save, initial, grammar }) {
  const values = initial ?? version
  const [level, setLevel] = useState(initial?.level ?? 'N5')
  const nextLesson = Math.max(0, ...grammar.filter((item) => item.level === level).map((item) => item.lesson_no)) + 1
  const [examples, setExamples] = useState(values?.examples ?? [])
  const [exercises, setExercises] = useState(values?.exercises ?? [])
  const [source, setSource] = useState(values?.source ?? 'SELF')
  const [validationError, setValidationError] = useState('')

  function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const fields = {
      structure: String(form.get('structure') ?? '').trim(),
      explanation: String(form.get('explanation') ?? '').trim(),
      source,
      source_note: source === 'REFERENCE' ? String(form.get('source_note') ?? '').trim() || null : null,
      examples: examples.map((item) => ({
        sentence_ja: item.sentence_ja.trim(),
        meaning_vi: item.meaning_vi.trim() || null,
        source: item.source,
        source_ref: item.source === 'TATOEBA' ? item.source_ref.trim() || null : null,
      })),
      exercises: exercises.map((exercise) => ({
        type: exercise.type,
        prompt: exercise.prompt.trim(),
        explanation: exercise.explanation.trim() || null,
        options: exercise.options.map((option) => ({ content: option.content.trim(), is_correct: option.is_correct })),
      })),
    }
    if (!fields.structure || !fields.explanation || (source === 'REFERENCE' && !fields.source_note)
      || fields.examples.some((item) => !item.sentence_ja || item.source === 'TATOEBA' && !item.source_ref)
      || fields.exercises.some((item) => !item.prompt || item.options.some((option) => !option.content)
        || item.options.filter(({ is_correct }) => is_correct).length !== 1)) {
      setValidationError('Hoàn thiện nội dung và bảo đảm mỗi bài tập có đúng bốn lựa chọn, một đáp án đúng.')
      return
    }
    setValidationError('')
    if (!point) {
      const lessonNo = Number(form.get('lesson_no'))
      const body = {
        point_code: String(form.get('point_code') ?? '').trim(),
        title: String(form.get('title') ?? '').trim(),
        level: String(form.get('level') ?? ''),
        lesson_no: lessonNo,
        initial_version: fields,
      }
      if (body.point_code && body.title && Number.isInteger(lessonNo) && lessonNo > 0) save(body)
      return
    }
    save(fields)
  }

  function changeExample(index, field, value) {
    setExamples((current) => current.map((item, position) => position === index ? { ...item, [field]: value } : item))
  }
  function changeExercise(index, field, value) {
    setExercises((current) => current.map((item, position) => position === index ? { ...item, [field]: value } : item))
  }
  function changeOption(exerciseIndex, optionIndex, field, value) {
    setExercises((current) => current.map((exercise, index) => {
      if (index !== exerciseIndex) return exercise
      return { ...exercise, options: exercise.options.map((option, position) => ({
        ...option, [field]: field === 'is_correct' ? position === optionIndex : position === optionIndex ? value : option[field],
      })) }
    }))
  }
  return <form className={styles.form} key={point?.id ?? 'new'} onSubmit={submit}>
    {validationError && <p role="alert">{validationError}</p>}
    {!point && <>
      <TextField name="point_code" label="Mã điểm ngữ pháp" defaultValue={initial?.point_code ?? ''} required maxLength={20} />
      <TextField name="title" label="Tên điểm ngữ pháp" defaultValue={initial?.title ?? ''} required maxLength={100} />
      <Select label="Cấp JLPT" name="level" value={level} onChange={(event) => setLevel(event.target.value)}><option>N5</option><option>N4</option></Select>
      <TextField name="lesson_no" label="Số thứ tự bài (tự động)" type="number" value={nextLesson}
        readOnly min="1" max="32767" required />
    </>}
    <TextField name="structure" label="Cấu trúc" defaultValue={values?.structure} required maxLength={300} />
    <TextField name="explanation" label="Giải thích" defaultValue={values?.explanation} required />
    <Select label="Nguồn" value={source} onChange={(event) => setSource(event.target.value)}>
      {sources.map(([value, name]) => <option value={value} key={value}>{name}</option>)}
    </Select>
    {source === 'REFERENCE' && <TextField name="source_note" label="Ghi chú nguồn" defaultValue={values?.source_note ?? ''} required maxLength={300} />}
    <div className={styles.entry}>
      <h3>Ví dụ</h3>
      {examples.map((item, index) => <fieldset className={styles.choices} key={index}>
        <legend>Ví dụ {index + 1}</legend>
        <TextField label="Câu tiếng Nhật" lang="ja" value={item.sentence_ja ?? ''} onChange={(event) => changeExample(index, 'sentence_ja', event.target.value)} required maxLength={500} />
        <TextField label="Nghĩa tiếng Việt" value={item.meaning_vi ?? ''} onChange={(event) => changeExample(index, 'meaning_vi', event.target.value)} maxLength={500} />
        <Select label="Nguồn ví dụ" value={item.source ?? 'SELF'} onChange={(event) => changeExample(index, 'source', event.target.value)}>
          <option value="SELF">Tự biên soạn</option><option value="AI_ASSISTED">AI hỗ trợ</option><option value="TATOEBA">Tatoeba</option>
        </Select>
        {item.source === 'TATOEBA' && <TextField label="Mã nguồn Tatoeba" value={item.source_ref ?? ''} onChange={(event) => changeExample(index, 'source_ref', event.target.value)} required maxLength={50} />}
        <Button type="button" variant="text" onClick={() => setExamples((current) => current.filter((_, position) => position !== index))}>Bỏ ví dụ</Button>
      </fieldset>)}
      <Button type="button" variant="secondary" onClick={() => setExamples((current) => [...current, { sentence_ja: '', meaning_vi: '', source: 'SELF' }])}>Thêm ví dụ</Button>
    </div>
    <div className={styles.entry}>
      <h3>Bài tập</h3>
      {exercises.map((exercise, index) => <fieldset className={styles.choices} key={index}>
        <legend>Bài tập {index + 1}</legend>
        <Select label="Dạng bài" value={exercise.type ?? 'SINGLE_CHOICE'} onChange={(event) => changeExercise(index, 'type', event.target.value)}>
          <option value="SINGLE_CHOICE">Chọn đáp án</option><option value="STAR_ORDER">Sắp xếp thành phần</option>
        </Select>
        <TextField label="Yêu cầu" lang="ja" value={exercise.prompt ?? ''} onChange={(event) => changeExercise(index, 'prompt', event.target.value)} required />
        <TextField label="Giải thích đáp án" value={exercise.explanation ?? ''} onChange={(event) => changeExercise(index, 'explanation', event.target.value)} />
        <p>Nhập đúng bốn lựa chọn và chọn một đáp án đúng.</p>
        <div className={styles.optionGrid}>
          {Array.from({ length: 4 }, (_, optionIndex) => {
            const option = exercise.options?.[optionIndex] ?? { content: '', is_correct: optionIndex === 0 }
            return <div className={styles.optionRow} key={optionIndex}>
              <TextField label={'Lựa chọn ' + (optionIndex + 1)} lang="ja" value={option.content ?? ''}
                onChange={(event) => changeOption(index, optionIndex, 'content', event.target.value)} required maxLength={500} />
              <label className={styles.radio}><input type="radio" name={'correct-' + index} checked={Boolean(option.is_correct)}
                onChange={() => changeOption(index, optionIndex, 'is_correct', true)} />Đáp án đúng</label>
            </div>
          })}
        </div>
        <Button type="button" variant="text" onClick={() => setExercises((current) => current.filter((_, position) => position !== index))}>Bỏ bài tập</Button>
      </fieldset>)}
      <Button type="button" variant="secondary" onClick={() => setExercises((current) => [...current, {
        type: 'SINGLE_CHOICE', prompt: '', explanation: '', options: Array.from({ length: 4 }, (_, index) => ({ content: '', is_correct: index === 0 })),
      }])}>Thêm bài tập</Button>
    </div>
    <Button disabled={busy} type="submit">{version ? 'Lưu bản nháp' : point ? 'Tạo phiên bản nháp' : 'Tạo điểm ngữ pháp'}</Button>
  </form>
}

function QuestionDropdown({ questions, value, onSelect, disabled }) {
  const [query, setQuery] = useState('')
  const dropdown = useRef(null)
  const search = useRef(null)
  const matches = questions.filter((item) => (item.level + ' · ' + item.prompt).toLocaleLowerCase()
    .includes(query.trim().toLocaleLowerCase()))
  function select(id) {
    onSelect(id)
    dropdown.current.open = false
    dropdown.current.querySelector('summary').focus()
  }
  return <details ref={dropdown} style={{ position: 'relative' }} onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false
  }} onToggle={() => {
    if (dropdown.current?.open) search.current?.focus()
    else setQuery('')
  }} onKeyDown={(event) => {
    if (event.key === 'Escape' && dropdown.current.open) {
      dropdown.current.open = false
      dropdown.current.querySelector('summary').focus()
    }
  }}>
    <summary aria-disabled={disabled} onClick={(event) => { if (disabled) event.preventDefault() }}
      style={{ cursor: disabled ? 'default' : 'pointer', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', gap: 'var(--space-2)', minHeight: 'var(--control-minimum)',
        padding: 'var(--space-2) var(--space-3)', border: 'var(--border-width) solid var(--color-border)',
        borderRadius: 'var(--radius-control)', background: 'var(--color-surface)', color: 'var(--color-primary)' }}>
      <span>{questions.find((item) => item.id === value)?.prompt ?? 'Chọn câu hỏi'}</span>
      <span aria-hidden="true">▾</span>
    </summary>
    <div className={styles.panel} style={{ position: 'absolute', insetInline: 0, zIndex: 5,
      maxBlockSize: 'min(24rem, 55vh)', overflow: 'auto' }}>
      <label>Tìm câu hỏi
        <input ref={search} type="search" value={query} onChange={(event) => setQuery(event.target.value)}
          style={{ outlineColor: 'var(--color-border)' }} />
      </label>
      <button type="button" onClick={() => select('')}>Tạo câu mới</button>
      {matches.map((item) => <button type="button" key={item.id} aria-pressed={item.id === value}
        style={{ textAlign: 'start' }} onClick={() => select(item.id)}>{item.level} · {item.prompt}</button>)}
      {!matches.length && <p role="status">Không tìm thấy câu hỏi.</p>}
    </div>
  </details>
}

function QuestionBank({ model }) {
  const [questionId, setQuestionId] = useState('')
  const [groupId, setGroupId] = useState('')
  const [imported, setImported] = useState(null)
  const [revision, setRevision] = useState(0)
  const question = model.data.questions.find(({ id }) => id === questionId)
  const group = model.data.groups.find(({ id }) => id === groupId)
  function selectQuestion(id) { setImported(null); setQuestionId(id) }
  function selectGroup(id) { setImported(null); setGroupId(id) }
  return <>
    <section className={styles.panel}>
      <h2>Chủ đề câu hỏi</h2>
      <QuestionTopicForm topics={model.data.topics} model={model} />
    </section>
    <ExcelImport kind="bank" busy={model.busy} onApply={(row) => {
      if (row.kind === 'question' && row.group_id) {
        const target = model.data.groups.find((item) => item.id === row.group_id)
        if (!target || target.level !== row.level || target.section !== row.section || target.locked)
          throw new Error('Mã nhóm phải tồn tại, cùng cấp và phần, chưa khóa sửa.')
      }
      if (row.kind === 'group') setGroupId('')
      else setQuestionId('')
      setImported(row)
      setRevision((n) => n + 1)
    }} />
    <section className={styles.panel}>
      <h2>{question ? 'Sửa câu hỏi' : 'Tạo câu hỏi'}</h2>
      <QuestionDropdown questions={model.data.questions} value={questionId} onSelect={selectQuestion} disabled={model.busy} />
      {question && <Button variant="secondary" disabled={model.busy}
        onClick={() => model.cloneQuestion({ id: question.id, body: { question_group_id: null, sort_order: null } },
          (created) => selectQuestion(created.id))}>Nhân bản câu hỏi</Button>}
      {question?.locked
        ? <div className={styles.row}><p>Câu này thuộc đề đã đăng, bị gỡ hoặc lưu trữ; cần nhân bản trước khi sửa.</p>
          </div>
        : <QuestionForm key={(question?.id ?? 'new') + ':' + revision} question={question}
          initial={!questionId && imported?.kind === 'question' ? imported : null} groups={model.data.groups} topics={model.data.topics} busy={model.busy}
          save={(body) => question
            ? model.updateQuestion({ id: question.id, body })
            : model.createQuestion(body, (created) => selectQuestion(created.id))} />}
      {model.data.questions.length === 0 && <AsyncState state="empty" title="Chưa có câu hỏi" description="Tạo câu hỏi đầu tiên để đưa vào đề JLPT." />}
    </section>
    <section className={styles.panel}>
      <h2>{group ? 'Sửa nhóm câu hỏi' : 'Tạo nhóm câu hỏi'}</h2>
      <Select label="Nhóm câu hỏi" value={groupId} onChange={(event) => selectGroup(event.target.value)} disabled={model.busy}>
        <option value="">Tạo nhóm mới</option>
        {model.data.groups.map((item) => <option key={item.id} value={item.id}>Nhóm {item.id} · {item.level} · {item.section}</option>)}
      </Select>
      {group && <Button variant="secondary" disabled={model.busy}
        onClick={() => model.cloneQuestionGroup(group.id, (created) => selectGroup(created.id))}>Nhân bản nhóm và câu</Button>}
      {group?.locked
        ? <div className={styles.row}><p>Nhóm thuộc đề đã đăng, bị gỡ hoặc lưu trữ; cần nhân bản trước khi sửa.</p>
          </div>
        : <QuestionGroupForm key={(group?.id ?? 'new') + ':' + revision} group={group}
          initial={!groupId && imported?.kind === 'group' ? imported : null} busy={model.busy}
          save={(body) => group
            ? model.updateQuestionGroup({ id: group.id, body })
            : model.createQuestionGroup(body, (created) => selectGroup(created.id))} />}
      {group && <p>{group.questions.length} câu trong nhóm. Thành viên được tạo hoặc nhân bản riêng ở mục Ngân hàng câu hỏi.</p>}
      {model.data.groups.length === 0 && <AsyncState state="empty" title="Chưa có nhóm câu hỏi" description="Nhóm cần có đoạn văn, audio hoặc hình ảnh dùng chung." />}
    </section>
  </>
}

function QuestionTopicForm({ topics, model }) {
  const [id, setId] = useState('')
  const [level, setLevel] = useState('N5')
  const [name, setName] = useState('')
  function submit(event) {
    event.preventDefault()
    const topicName = name.trim()
    if (!topicName) return
    const done = () => { setName(''); setId('') }
    if (id) model.renameQuestionTopic(id, { topic_name: topicName }, done)
    else model.createQuestionTopic({ level, topic_name: topicName }, done)
  }
  return <form className={styles.form} onSubmit={submit}>
    <Select label="Chủ đề" value={id} onChange={(event) => {
      const topic = topics.find((item) => item.id === event.target.value)
      setId(event.target.value); setName(topic?.topic_name ?? '')
      if (topic) setLevel(topic.level)
    }}>
      <option value="">Tạo chủ đề mới</option>
      {topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.level} · {topic.topic_name}</option>)}
    </Select>
    <Select label="Cấp JLPT" value={level} disabled={Boolean(id)} onChange={(event) => setLevel(event.target.value)}>
      <option>N5</option><option>N4</option>
    </Select>
    <TextField label="Tên chủ đề" value={name} onChange={(event) => setName(event.target.value)} required maxLength={100} />
    <Button type="submit" disabled={model.busy || !name.trim()}>{id ? 'Đổi tên chủ đề' : 'Tạo chủ đề'}</Button>
  </form>
}

function QuestionForm({ question, initial, groups, topics, busy, save }) {
  const values = initial ?? question
  const [level, setLevel] = useState(values?.level ?? 'N5')
  const [section, setSection] = useState(values?.section ?? 'VOCABULARY')
  const [topicId, setTopicId] = useState(values?.question_topic_id ?? '')
  const [source, setSource] = useState(values?.source ?? 'SELF')
  const [validationError, setValidationError] = useState('')
  const options = values?.options ?? Array.from({ length: 4 }, (_, index) => ({ content: '', is_correct: index === 0 }))
  function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const groupId = String(fields.get('question_group_id') ?? '') || null
    const body = {
      level, section, question_topic_id: topicId || null, type: String(fields.get('type') ?? 'SINGLE_CHOICE'),
      prompt: String(fields.get('prompt') ?? '').trim(),
      question_group_id: groupId,
      sort_order: groupId ? Number(fields.get('sort_order')) : null,
      audio_key: String(fields.get('audio_key') ?? '').trim() || null,
      image_key: String(fields.get('image_key') ?? '').trim() || null,
      explanation: String(fields.get('explanation') ?? '').trim() || null,
      source,
      source_note: source === 'REFERENCE' ? String(fields.get('source_note') ?? '').trim() || null : null,
      options: options.map((option, index) => ({
        content: String(fields.get('option_' + index) ?? '').trim(),
        is_correct: Number(fields.get('correct_option')) === index + 1,
      })),
    }
    if (!topicId || !topics.some((topic) => topic.id === topicId && topic.level === level) || !body.prompt || body.options.some(({ content }) => !content)
      || body.options.filter(({ is_correct }) => is_correct).length !== 1
      || groupId && (!body.sort_order || groups.find(({ id }) => id === groupId)?.level !== level
        || groups.find(({ id }) => id === groupId)?.section !== section)
      || section === 'LISTENING' && !body.audio_key && !groups.find(({ id }) => id === groupId)?.audio_key
      || source === 'REFERENCE' && !body.source_note) {
      setValidationError('Kiểm tra chủ đề cùng cấp, câu hỏi, bốn lựa chọn, đáp án đúng, nguồn và nhóm/audio.')
      return
    }
    setValidationError('')
    save(body)
  }
  return <form className={styles.form} onSubmit={submit}>
    {validationError && <p role="alert">{validationError}</p>}
    <div className={styles.grid}>
      <Select label="Cấp JLPT" value={level} onChange={(event) => { setLevel(event.target.value); setTopicId('') }}><option>N5</option><option>N4</option></Select>
      <SectionSelect value={section} onChange={(event) => setSection(event.target.value)} />
    </div>
    <Select label="Chủ đề câu hỏi" value={topicId} required onChange={(event) => setTopicId(event.target.value)}>
      <option value="">Chọn chủ đề</option>
      {topics.filter((topic) => topic.level === level).map((topic) => <option key={topic.id} value={topic.id}>{topic.topic_name}</option>)}
    </Select>
    {!topics.some((topic) => topic.level === level) && <p role="status">Tạo chủ đề cho cấp này trước khi lưu câu hỏi.</p>}
    <Select label="Nhóm dùng chung" name="question_group_id" defaultValue={initial?.group_id ?? question?.question_group_id ?? ''}>
      <option value="">Câu đứng riêng</option>
      {groups.filter((item) => item.level === level && item.section === section).map((item) =>
        <option value={item.id} key={item.id}>Nhóm {item.id}</option>)}
    </Select>
    <TextField name="sort_order" label="Thứ tự trong nhóm" type="number" min="1" defaultValue={values?.sort_order || 1} />
    <Select label="Dạng câu hỏi" name="type" defaultValue={values?.type ?? 'SINGLE_CHOICE'}>
      <option value="SINGLE_CHOICE">Chọn đáp án</option><option value="STAR_ORDER">Sắp xếp thành phần</option>
    </Select>
    <TextField name="prompt" label="Nội dung câu hỏi" lang="ja" defaultValue={values?.prompt} required />
    <TextField name="audio_key" label="Khóa audio" defaultValue={values?.audio_key ?? ''} maxLength={300} />
    <TextField name="image_key" label="Khóa hình ảnh" defaultValue={values?.image_key ?? ''} maxLength={300} />
    <TextField name="explanation" label="Giải thích" defaultValue={values?.explanation ?? ''} />
    <SourceSelect value={source} onChange={(event) => setSource(event.target.value)} />
    {source === 'REFERENCE' && <TextField name="source_note" label="Ghi chú nguồn" defaultValue={values?.source_note ?? ''} required maxLength={300} />}
    <fieldset className={styles.choices}><legend>Bốn lựa chọn</legend>
      {options.map((option, index) => <TextField key={index} name={'option_' + index} label={'Lựa chọn ' + (index + 1)}
        lang="ja" defaultValue={option.content} required maxLength={500} />)}
      <Select label="Đáp án đúng" name="correct_option" defaultValue={String((options.find(({ is_correct }) => is_correct)?.option_no) ?? (options.findIndex(({ is_correct }) => is_correct) + 1 || 1))}>
        {[1, 2, 3, 4].map((number) => <option key={number}>{number}</option>)}
      </Select>
    </fieldset>
    <Button type="submit" disabled={busy}>{question ? 'Lưu câu hỏi' : 'Tạo câu hỏi'}</Button>
  </form>
}

function QuestionGroupForm({ group, initial, busy, save }) {
  const values = initial ?? group
  const [level, setLevel] = useState(values?.level ?? 'N5')
  const [section, setSection] = useState(values?.section ?? 'VOCABULARY')
  const [source, setSource] = useState(values?.source ?? 'SELF')
  const [validationError, setValidationError] = useState('')
  function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const body = {
      level, section,
      passage: String(fields.get('passage') ?? '').trim() || null,
      audio_key: String(fields.get('audio_key') ?? '').trim() || null,
      image_key: String(fields.get('image_key') ?? '').trim() || null,
      source,
      source_note: source === 'REFERENCE' ? String(fields.get('source_note') ?? '').trim() || null : null,
    }
    if ((!body.passage && !body.audio_key && !body.image_key) || source === 'REFERENCE' && !body.source_note) {
      setValidationError('Nhóm cần có đoạn văn, audio hoặc hình ảnh; nguồn tham khảo cần ghi chú.')
      return
    }
    setValidationError('')
    save(body)
  }
  return <form className={styles.form} onSubmit={submit}>
    {validationError && <p role="alert">{validationError}</p>}
    <div className={styles.grid}>
      <Select label="Cấp JLPT" value={level} onChange={(event) => setLevel(event.target.value)}><option>N5</option><option>N4</option></Select>
      <SectionSelect value={section} onChange={(event) => setSection(event.target.value)} />
    </div>
    <TextField name="passage" label="Đoạn văn dùng chung" lang="ja" defaultValue={values?.passage ?? ''} />
    <TextField name="audio_key" label="Khóa audio dùng chung" defaultValue={values?.audio_key ?? ''} maxLength={300} />
    <TextField name="image_key" label="Khóa hình ảnh dùng chung" defaultValue={values?.image_key ?? ''} maxLength={300} />
    <SourceSelect value={source} onChange={(event) => setSource(event.target.value)} />
    {source === 'REFERENCE' && <TextField name="source_note" label="Ghi chú nguồn" defaultValue={values?.source_note ?? ''} required maxLength={300} />}
    <Button type="submit" disabled={busy}>{group ? 'Lưu nhóm' : 'Tạo nhóm'}</Button>
  </form>
}

function ExamEditor({ model }) {
  const [examId, setExamId] = useState('')
  const [action, setAction] = useState(null)
  const [excluded, setExcluded] = useState([])
  const exam = model.data.exams.find(({ id }) => id === examId)
  return <>
    <section className={styles.panel}>
      <h2>Đề JLPT</h2>
      {excluded.length > 0 && <p role="status">Bản sao đã bỏ {excluded.length} câu/nhóm bị gỡ theo hợp đồng.</p>}
      <Select label="Đề trong kho" value={examId} onChange={(event) => {
        setExamId(event.target.value)
        setExcluded([])
      }} disabled={model.busy}>
        <option value="">Tạo đề nháp</option>
        {model.data.exams.map((item) => <option key={item.id} value={item.id}>{item.title} · {statuses[item.status]}</option>)}
      </Select>
      {exam && <article className={styles.entry}>
        <h3>{exam.title}</h3><div className={styles.row}><Badge>{statuses[exam.status]}</Badge><Badge>{exam.level} · {exam.exam_type}</Badge></div>
        <div className={styles.row}>
          {exam.status === 'DRAFT' && <>
            <Button disabled={model.busy} onClick={() => setAction({ type: 'publish-exam', exam })}>Đăng đề</Button>
            <Button variant="danger" disabled={model.busy} onClick={() => setAction({ type: 'delete-exam', exam })}>Xóa nháp</Button>
          </>}
          {exam.status === 'PUBLISHED' && <Button variant="secondary" disabled={model.busy}
            onClick={() => setAction({ type: 'archive-exam', exam })}>Lưu trữ đề</Button>}
          <Button variant="secondary" disabled={model.busy}
            onClick={() => model.cloneExam({ id: exam.id }, (result) => {
              setExamId(result.exam.id)
              setExcluded(result.excluded_items)
            })}>Nhân bản thành đề nháp</Button>
        </div>
      </article>}
      {model.data.exams.length === 0 && <AsyncState state="empty" title="Chưa có đề JLPT" description="Tạo đề nháp để bắt đầu soạn." />}
    </section>
    <section className={styles.panel}>
      <h2>{exam ? 'Cập nhật đề nháp' : 'Tạo đề nháp'}</h2>
      {exam && exam.status !== 'DRAFT'
        ? <p>Đề đã đăng hoặc đã lưu trữ không sửa trực tiếp. Hãy nhân bản để tạo đề nháp.</p>
        : <ExamDraftForm key={exam?.id ?? 'new'} exam={exam} data={model.data} busy={model.busy}
          save={(body) => exam
            ? model.updateExamDraft({ id: exam.id, body })
            : model.createExamDraft(body, (created) => setExamId(created.id))} />}
    </section>
    <ConfirmAction action={action} busy={model.busy} cancel={() => setAction(null)} confirm={async () => {
      const { exam: target, type } = action
      await (type === 'delete-exam' ? model.deleteExamDraft(target.id)
        : type === 'publish-exam' ? model.publishExam(target.id) : model.archiveExam(target.id))
      setAction(null)
    }} />
  </>
}

function QuestionPicker({ code, name, standalone, groups, selectedItems, topics, maxQuestions }) {
  const [topicId, setTopicId] = useState('')
  const [query, setQuery] = useState('')
  const [checked, setChecked] = useState(() => new Set(selectedItems))
  const [randomCount, setRandomCount] = useState('5')
  const [randomMessage, setRandomMessage] = useState('')
  const normalize = (text) => String(text).toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
  const matches = (text) => normalize(text).includes(normalize(query.trim()))
  const questions = standalone.map((question) => ({ value: 'Q:' + question.id, label: question.prompt, search: question.id, topics: [question.question_topic_id] }))
  const groupItems = groups.map((group) => ({
    value: 'G:' + group.id,
    label: 'Nhóm ' + group.id + ' · ' + group.questions.length + ' câu' + (group.passage ? ' · ' + group.passage : ''),
    search: group.questions.map((question) => question.prompt).join(' '),
    topics: group.questions.map((question) => question.question_topic_id),
  }))
  const items = [...questions, ...groupItems]
  const visible = (item) => (!topicId || item.topics.includes(topicId)) && matches(item.label + ' ' + item.search)
  function selectRandom() {
    const count = Number(randomCount)
    if (!/^[1-9]\d*$/.test(randomCount) || !Number.isSafeInteger(count)) {
      setRandomMessage({ error: true, text: 'Nhập số câu nguyên lớn hơn 0.' })
      return
    }
    const currentCount = items.reduce((total, item) => total + (checked.has(item.value) ? item.topics.length : 0), 0)
    if (maxQuestions && currentCount + count > maxQuestions) {
      setRandomMessage({ error: true, text: 'Phần này chỉ còn chỗ cho ' + Math.max(0, maxQuestions - currentCount) + ' câu.' })
      return
    }
    const values = chooseRandomQuestions(items, checked, topicId, count)
    if (!values) {
      setRandomMessage({ error: true, text: 'Không đủ câu chưa chọn để thêm đúng số lượng. Nhóm cùng chủ đề phải được chọn nguyên nhóm.' })
      return
    }
    setChecked((previous) => new Set([...previous, ...values]))
    setRandomMessage({ error: false, text: 'Đã chọn thêm ' + count + ' câu ngẫu nhiên.' })
  }
  return <>
    <Select label={'Chủ đề · ' + name} value={topics.some((topic) => topic.id === topicId) ? topicId : ''} onChange={(event) => {
      setTopicId(event.target.value); setRandomMessage('')
    }}>
      <option value="">Tất cả chủ đề</option>
      {topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.topic_name}</option>)}
    </Select>
    <div className={styles.row} style={{ alignItems: 'end' }}>
      <TextField label="Số câu chọn ngẫu nhiên" inputMode="numeric" value={randomCount} onChange={(event) => {
        setRandomCount(event.target.value); setRandomMessage('')
      }} />
      <Button variant="secondary" disabled={!topicId} onClick={selectRandom}>Chọn ngẫu nhiên</Button>
    </div>
    <p>Chọn chủ đề trước. Nút thêm câu chưa chọn trong phần này, gồm cả nhóm có mọi câu cùng chủ đề.</p>
    {randomMessage && <p role={randomMessage.error ? 'alert' : 'status'}
      style={randomMessage.error ? { color: 'var(--color-danger)' } : undefined}>{randomMessage.text}</p>}
    <TextField type="search" label={'Tìm câu hoặc nhóm · ' + name} value={query}
      onChange={(event) => setQuery(event.target.value)} />
    <div className={styles.questionPicker} role="group" aria-label={'Chọn câu cho phần ' + name} tabIndex={0}>
      {items.map((item) => <label className={styles.radio} key={item.value} style={visible(item) ? undefined : { display: 'none' }}>
        <input type="checkbox" name={'items_' + code} value={item.value} checked={checked.has(item.value)} onChange={(event) => {
          const isChecked = event.target.checked
          setChecked((previous) => {
            const next = new Set(previous)
            if (isChecked) next.add(item.value)
            else next.delete(item.value)
            return next
          })
          setRandomMessage('')
        }} />
        <span>{item.label}</span>
      </label>)}
      {!items.some(visible) && <p role="status">{query ? 'Không tìm thấy câu hoặc nhóm phù hợp.' : 'Chưa có câu hoặc nhóm phù hợp với cấp và phần này.'}</p>}
    </div>
  </>
}

function ExamDraftForm({ exam, data, busy, save }) {
  const [level, setLevel] = useState(exam?.level ?? 'N5')
  const [type, setType] = useState(exam?.exam_type ?? 'SHORT')
  const [validationError, setValidationError] = useState('')
  const selected = (section) => new Set((exam?.sections.find(({ code }) => code === section)?.items ?? [])
    .map((item) => item.kind === 'QUESTION' ? 'Q:' + item.question_id : 'G:' + item.question_group_id))
  function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const body = {
      title: String(fields.get('title') ?? '').trim(),
      level: String(fields.get('level') ?? 'N5'),
      exam_type: type,
      sections: sections.map(({ code }) => ({
        code,
        minutes: Number(fields.get('minutes_' + code)),
        items: fields.getAll('items_' + code).map((value) => {
          const [kind, id] = String(value).split(':')
          return kind === 'Q' ? { kind: 'QUESTION', question_id: id } : { kind: 'QUESTION_GROUP', question_group_id: id }
        }),
      })),
    }
    if (!body.title || body.sections.some(({ minutes }) => !Number.isInteger(minutes) || minutes < 1)) {
      setValidationError('Nhập tên đề và thời lượng hợp lệ cho cả ba phần.')
      return
    }
    if (type === 'FULL' && body.sections.some(({ code, items }) => {
      const count = items.reduce((total, item) => total + (item.kind === 'QUESTION' ? 1
        : data.groups.find((group) => group.id === item.question_group_id)?.questions.length ?? 0), 0)
      return count > fullStructure[level][code][0]
    })) {
      setValidationError('Số câu vượt cấu trúc đề FULL. Giảm số câu trong từng phần.')
      return
    }
    setValidationError('')
    save(body)
  }
  return <form className={styles.form} onSubmit={submit}>
    {validationError && <p role="alert">{validationError}</p>}
    <TextField name="title" label="Tên đề" defaultValue={exam?.title} required maxLength={200} />
    <Select label="Cấp JLPT" name="level" value={level} onChange={(event) => setLevel(event.target.value)}><option>N5</option><option>N4</option></Select>
    <Select label="Loại đề" value={type} onChange={(event) => setType(event.target.value)}><option value="SHORT">Rút gọn</option><option value="FULL">Đầy đủ</option></Select>
    <p>{type === 'FULL' ? 'Đề FULL cần đúng số câu và thời gian của từng phần khi đăng.' : 'Đề SHORT cần ít nhất 5 câu mỗi phần khi đăng.'} Nhóm câu giữ nguyên thứ tự.</p>
    {sections.map(({ code, name, minutes }) => {
      const selectedItems = selected(code)
      const standalone = data.questions.filter((item) => item.level === level
        && item.section === code && !item.question_group_id && !item.taken_down)
      const availableGroups = data.groups.filter((item) => item.level === level
        && item.section === code && !item.taken_down && item.questions.every((question) => !question.taken_down))
      return <fieldset className={styles.choices} key={code}>
        <legend>{name}</legend>
        {type === 'FULL' && <p>Mục tiêu {fullStructure[level][code][0]} câu · {fullStructure[level][code][1]} phút</p>}
        <TextField key={type + level} name={'minutes_' + code} type="number" label="Số phút" readOnly={type === 'FULL'}
          defaultValue={type === 'FULL' ? fullStructure[level][code][1] : exam?.sections.find((item) => item.code === code)?.minutes ?? minutes} min="1" max="32767" required />
        <QuestionPicker key={level + code} code={code} name={name} standalone={standalone} groups={availableGroups} selectedItems={selectedItems}
          topics={data.topics.filter((topic) => topic.level === level)} maxQuestions={type === 'FULL' ? fullStructure[level][code][0] : undefined} />
      </fieldset>
    })}
    <Button type="submit" disabled={busy}>{exam ? 'Lưu đề nháp' : 'Tạo đề nháp'}</Button>
  </form>
}

function SectionSelect(props) {
  return <Select label="Phần thi" {...props}>{sections.map(({ code, name }) => <option value={code} key={code}>{name}</option>)}</Select>
}

function SourceSelect(props) {
  return <Select label="Nguồn" {...props}>{sources.map(([value, name]) => <option value={value} key={value}>{name}</option>)}</Select>
}

function ConfirmAction({ action, busy, cancel, confirm }) {
  if (!action) return null
  const title = action.type === 'delete-version' ? 'Xóa bản nháp ngữ pháp?'
    : action.type === 'publish-version' ? 'Đăng phiên bản ngữ pháp?'
      : action.type === 'archive-version' ? 'Lưu trữ phiên bản ngữ pháp?'
        : action.type === 'delete-exam' ? 'Xóa đề nháp?'
          : action.type === 'publish-exam' ? 'Đăng đề JLPT?'
            : 'Lưu trữ đề?'
  return <Dialog open onClose={cancel} title={title} description="Thao tác sẽ được gửi đến máy chủ và không thể thay bằng dữ liệu mẫu.">
    <div className={styles.row}>
      <Button variant="secondary" disabled={busy} onClick={cancel}>Hủy</Button>
      <Button variant={action.type.startsWith('delete') ? 'danger' : 'primary'} disabled={busy} onClick={confirm}>
        {action.type.startsWith('delete') ? 'Xác nhận xóa' : action.type.startsWith('publish') ? 'Xác nhận đăng' : 'Xác nhận lưu trữ'}
      </Button>
    </div>
  </Dialog>
}
