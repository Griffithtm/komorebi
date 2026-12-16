import { getAccount } from '../../account/index.js'

export async function readLearningSettings(signal) {
  const account = await getAccount(signal)
  const flags = ['show_furigana', 'show_han_viet', 'show_stroke_hint', 'sound_enabled']
  if (!account || flags.some((key) => typeof account[key] !== 'boolean') ||
    !['CROSS', 'PLAIN'].includes(account.writing_grid) ||
    ![null, 'INTRO', 'N5', 'N4'].includes(account.current_level))
    throw new Error('Máy chủ trả cài đặt học không hợp lệ.')
  return { ...Object.fromEntries([...flags, 'writing_grid', 'current_level'].map((key) => [key, account[key]])), user_id: account.user_id }
}
