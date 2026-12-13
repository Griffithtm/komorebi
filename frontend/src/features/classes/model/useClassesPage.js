import { useState, useSyncExternalStore } from 'react'
import { readClassPreview, restoreTeacher, subscribeClasses, suspendTeacher } from './classStore.js'

export function useClassesPage(onNotice) {
  const data = useSyncExternalStore(subscribeClasses, readClassPreview)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const finish = (message) => { setError(''); setNotice(message) }
  const fail = (message) => { setNotice(''); setError(message) }
  const values = (event) => { event.preventDefault(); return Object.fromEntries(new FormData(event.currentTarget)) }

  function suspend(event) {
    const { reason } = values(event)
    if (!reason.trim()) return fail('Nhập lý do tạm ngưng.')
    suspendTeacher(reason.trim())
    onNotice?.({ audience: ['teacher', 'learner'], message: 'Giáo viên mẫu bị tạm ngưng. Các lớp đã lưu trữ.' })
    finish('Đã tạm ngưng giáo viên và lưu trữ các lớp mẫu.')
  }

  return {
    data, notice, error, suspend,
    restore() { restoreTeacher(); finish('Đã khôi phục giáo viên. Các lớp vẫn ở trạng thái lưu trữ.') },
  }
}
