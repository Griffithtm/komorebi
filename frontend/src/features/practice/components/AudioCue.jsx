import { useEffect, useRef, useState } from 'react'
import { Button } from '../../../shared/ui/index.js'
import { sampleAudio, speakSample } from '../model/audio.js'
import styles from '../Practice.module.css'

export function AudioCue({ item, label = 'Nghe phát âm', audioUrl, autoPlay = false, remoteOnly = false }) {
  const [error, setError] = useState(false)
  const [failedFiles, setFailedFiles] = useState([])
  const [pending, setPending] = useState(false)
  const playback = useRef(null)
  const audioElement = useRef(null)
  const bundled = remoteOnly ? null : sampleAudio(item)
  const sources = [...new Set([audioUrl, bundled].filter(Boolean))]
  const file = sources.find((source) => !failedFiles.includes(source))
  const usingBackup = Boolean(audioUrl && file && file !== audioUrl && failedFiles.includes(audioUrl))
  useEffect(() => {
    const element = audioElement.current
    return () => { element?.pause() }
  }, [file])
  function retryFiles() {
    playback.current?.abort()
    playback.current = null
    setPending(false)
    setError(false)
    setFailedFiles([])
  }
  useEffect(() => () => playback.current?.abort(), [])
  async function playSample() {
    if (playback.current) return
    const controller = new AbortController()
    playback.current = controller
    setError(false)
    setPending(true)
    const played = await speakSample(item.speechText ?? item.glyph, { signal: controller.signal })
    if (!controller.signal.aborted) { setError(!played); setPending(false) }
    playback.current = null
  }

  if (file) {
    return <div className={styles.stackSmall + ' ' + styles.audioPlayer}>
      <audio ref={audioElement} key={file} className={styles.audio} src={file} aria-label={label} controls preload="none" autoPlay={autoPlay}
        onError={() => setFailedFiles((previous) => previous.includes(file) ? previous : [...previous, file])} />
      {usingBackup && <div role="status">
        <p>Âm thanh từ kho chưa phát được. Đã chuyển sang MP3 dự phòng; bấm phát để nghe.</p>
        <Button variant="secondary" onClick={retryFiles}>Thử lại âm thanh từ kho</Button>
      </div>}
    </div>
  }
  if (remoteOnly) return <div className={styles.stackSmall} role={audioUrl ? 'alert' : 'status'}>
    <p>{audioUrl ? 'Không tải được âm thanh của từ này. Hãy thử lại hoặc chọn từ khác.' : 'Từ này chưa có âm thanh hoặc kho âm thanh chưa được cấu hình.'}</p>
    {audioUrl && <Button variant="secondary" onClick={retryFiles}>Thử lại âm thanh</Button>}
  </div>
  return (
    <div className={styles.stackSmall}>
      {sources.length > 0 && <div role="status">
        <p>Các tệp âm thanh chưa phát được. Bạn có thể thử giọng đọc của thiết bị hoặc tải lại tệp.</p>
        <Button variant="secondary" onClick={retryFiles}>Thử lại tệp âm thanh</Button>
      </div>}
      <Button variant="secondary" disabled={pending} onClick={playSample}>{pending ? 'Đang tải giọng đọc…' : label}</Button>
      {error && <div role="alert">
        <p>Mẫu này chưa có tệp âm thanh hoặc thiết bị chưa có giọng tiếng Nhật.</p>
        <Button variant="secondary" onClick={playSample}>
          Thử lại âm thanh
        </Button>
      </div>}
    </div>
  )
}
