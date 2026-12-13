import { useState } from 'react'
import { Button } from '../../../shared/ui/index.js'
import { sampleAudio, speakSample } from '../model/audio.js'
import styles from '../Practice.module.css'

export function AudioCue({ item, label = 'Nghe phát âm' }) {
  const [error, setError] = useState(false)
  const file = sampleAudio(item)
  if (file) {
    return <audio className={styles.audio} src={file} aria-label={label} controls preload="none" />
  }
  return (
    <div className={styles.stackSmall}>
      <Button variant="secondary" onClick={() => setError(!speakSample(item.speechText ?? item.glyph))}>{label}</Button>
      {error && <p role="status">Mẫu này chưa có tệp âm thanh. Thiết bị chưa có giọng tiếng Nhật.</p>}
    </div>
  )
}
