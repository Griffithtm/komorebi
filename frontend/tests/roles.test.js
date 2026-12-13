import assert from 'node:assert/strict'
import test from 'node:test'
import { findRole, roles } from '../src/app/roles.js'

test('có một đường dẫn riêng cho khách và mỗi vai trò', () => {
  assert.equal(roles.length, 5)
  assert.equal(new Set(roles.map((role) => role.path)).size, roles.length)
  for (const role of roles) {
    assert.equal(findRole(role.path), role)
  }
})

test('chấp nhận dấu gạch chéo cuối URL và nhận diện đường dẫn lạ', () => {
  assert.equal(findRole('/preview/teacher/')?.theme, 'teacher')
  assert.equal(findRole('/lop-khong-ton-tai'), undefined)
})
