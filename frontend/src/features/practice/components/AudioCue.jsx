import { useState } from 'react'
import { Button } from '../../../shared/ui/index.js'
import { sampleAudio, speakSample } from '../model/audio.js'
import styles from '../Practice.module.css'

export function AudioCue({ item, label = 'Nghe phát âm', enabled = true }) {
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  const file = sampleAudio(item)
  function playSample() {
    setError(!speakSample(item.speechText ?? item.glyph))
  }

  if (!enabled) return <p className={styles.muted} role="status">Âm thanh đang tắt theo cài đặt học.</p>

  if (file) {
    return <div className={styles.stackSmall}>
      <audio key={retry} className={styles.audio} src={file} aria-label={label} controls preload="none"
        onError={() => setError(true)} />
      {error && <div role="alert">
        <p>Không thể phát tệp âm thanh này.</p>
        <Button variant="secondary" onClick={() => { setError(false); setRetry((value) => value + 1) }}>
          Thử lại âm thanh
        </Button>
      </div>}
    </div>
  }
  return (
    <div className={styles.stackSmall}>
      <Button variant="secondary" onClick={playSample}>{label}</Button>
      {error && <div role="alert">
        <p>Mẫu này chưa có tệp âm thanh hoặc thiết bị chưa có giọng tiếng Nhật.</p>
        <Button variant="secondary" onClick={playSample}>
          Thử lại âm thanh
        </Button>
      </div>}
    </div>
  )
}
