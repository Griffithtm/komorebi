import assert from 'node:assert/strict'
import test from 'node:test'
import { currentLevelScopes, currentTopic, pendingAssignments, formatDashboardDeadline,
  dailyGoalMessage, xpProgress, formatDashboardDay } from '../src/features/practice/model/dashboard.js'

test('FR-805: cấp theo tài khoản, Nhập môn gồm cả hai bảng Kana', () => {
  const scopes = [
    { scope_type: 'LEVEL', scope_key: 'N4' }, { scope_type: 'LEVEL', scope_key: 'N5' },
    { scope_type: 'KANA_TABLE', scope_key: 'HIRAGANA' }, { scope_type: 'KANA_TABLE', scope_key: 'KATAKANA' },
  ]
  assert.deepEqual(currentLevelScopes(scopes, 'N5'), [scopes[1]])
  assert.deepEqual(currentLevelScopes(scopes, 'INTRO'), scopes.slice(2))
  assert.deepEqual(currentLevelScopes(scopes, null), [])
})

test('FR-805: chủ đề đúng cấp, theo sort_order, bỏ chủ đề đã thuộc và rỗng', () => {
  const topics = [
    { id: '10', level: 'N5', sort_order: 2, name: 'Sau', item_count: 5 },
    { id: '99', level: 'N5', sort_order: 1, name: 'Trước', item_count: 5 },
    { id: '1', level: 'N4', sort_order: 1, name: 'N4', item_count: 5 },
    { id: '2', level: 'N5', sort_order: 0, name: 'Rỗng', item_count: 0 },
  ]
  const scopes = topics.map(({ id }) => ({ scope_type: 'TOPIC', scope_key: id, percent: 0 }))
  assert.equal(currentTopic(scopes, topics, 'N5').name, 'Trước')
  scopes[1].percent = 100
  assert.equal(currentTopic(scopes, topics, 'N5').name, 'Sau')
  assert.equal(currentTopic(scopes, topics, 'INTRO'), null)
  assert.equal(currentTopic([], topics, 'N5'), null)
  assert.equal(topics[0].id, '10')
})

test('FR-805: chỉ bài mở chưa nộp, gần hạn trước, không sửa mảng nguồn', () => {
  const items = [
    { id: '2', status: 'OPEN', submission_status: 'IN_PROGRESS', due_at: '2026-12-17T00:00:00Z' },
    { id: '1', status: 'OPEN', submission_status: 'NOT_STARTED', due_at: '2026-12-16T00:00:00Z' },
    { id: '3', status: 'CLOSED', submission_status: 'NOT_STARTED' },
    { id: '4', status: 'OPEN', submission_status: 'SUBMITTED' },
    { id: '5', status: 'OPEN', submission_status: 'MISSED' },
  ]
  assert.deepEqual(pendingAssignments(items).map(({ id }) => id), ['1', '2'])
  assert.equal(items[0].id, '2')
  assert.deepEqual(pendingAssignments([]), [])
})

test('ARCH-02: hạn nộp hiển thị ngày Việt Nam qua mốc nửa đêm', () => {
  const label = formatDashboardDeadline('2026-12-15T18:00:00Z')
  assert.match(label, /16/)
  assert.match(label, /01:00/)
})

test('BR-16: mục tiêu ngày giữ số vượt mục tiêu và giải thích đúng các mốc', () => {
  assert.equal(dailyGoalMessage(0, 5), 'Còn 5 mục để đạt mục tiêu.')
  assert.equal(dailyGoalMessage(4, 5), 'Còn 1 mục để đạt mục tiêu.')
  assert.equal(dailyGoalMessage(5, 5), 'Đã đạt mục tiêu hôm nay.')
  assert.equal(dailyGoalMessage(6, 5), 'Đã vượt mục tiêu 1 mục.')
  assert.equal(dailyGoalMessage(0, 0), 'Bạn chưa đặt mục tiêu ngày.')
})

test('BR-17: tiến độ XP chuyển cấp tại đúng bội số 500, không tự tạo XP', () => {
  assert.deepEqual(xpProgress(0), { earned: 0, remaining: 500 })
  assert.deepEqual(xpProgress(499), { earned: 499, remaining: 1 })
  assert.deepEqual(xpProgress(500), { earned: 0, remaining: 500 })
  assert.deepEqual(xpProgress(501), { earned: 1, remaining: 499 })
  assert.deepEqual(xpProgress(1499), { earned: 499, remaining: 1 })
})

test('ARCH-02: lời chào dùng ngày máy chủ và tên tháng Việt Nam', () => {
  const day = formatDashboardDay('2026-12-16')
  assert.match(day, /16/)
  assert.match(day, /tháng 12/i)
  assert.match(day, /2026/)
})
