import { useState } from 'react'

const examples = {
  hiragana: { label: 'Hiragana', glyph: 'あ' },
  katakana: { label: 'Katakana', glyph: 'ア' },
  kanji: { label: 'Kanji', glyph: '日' },
}

export const scriptOptions = Object.entries(examples).map(([id, example]) => ({ id, ...example }))

export const previewStates = [
  { value: 'loading', label: 'Đang tải' },
  { value: 'empty', label: 'Rỗng' },
  { value: 'error', label: 'Lỗi' },
  { value: 'forbidden', label: 'Thiếu quyền' },
]

export function usePreviewPage() {
  const [script, setScript] = useState('hiragana')
  const [caption, setCaption] = useState('')
  const [state, setState] = useState('empty')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [feedback, setFeedback] = useState('')
  const captionText = caption.trim()

  function confirmExample() {
    setDialogOpen(false)
    setFeedback(captionText ? `Đã xem mẫu với ghi chú “${captionText}”.` : 'Đã xem chữ mẫu.')
  }

  return {
    script,
    caption,
    captionText,
    state,
    dialogOpen,
    feedback,
    example: examples[script],
    changeScript: (event) => setScript(event.target.value),
    changeCaption: (event) => setCaption(event.target.value),
    openDialog: () => setDialogOpen(true),
    closeDialog: () => setDialogOpen(false),
    selectState: setState,
    retryPreview: () => setState('empty'),
    confirmExample,
  }
}
