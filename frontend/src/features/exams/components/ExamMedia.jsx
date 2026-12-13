import { examMediaUrl } from '../model/liveExam.js'
import styles from '../pages/ExamsFlowPage.module.css'

export function ExamMedia({ audioKey, imageKey }) {
  const audio = examMediaUrl(audioKey)
  const image = examMediaUrl(imageKey)
  return <>
    {audio && <audio controls src={audio} preload="none" className={styles.examMedia} aria-label="Âm thanh câu hỏi" />}
    {image && <img src={image} loading="lazy" className={styles.examMedia} alt="Hình minh họa câu hỏi" />}
    {(audioKey && !audio || imageKey && !image) && <p className={styles.detail}>Tệp đính kèm của câu hỏi chưa truy cập được.</p>}
  </>
}
