import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkSource } from '../tools/check-architecture.js';

const dependencies = new Set(['react', 'react-dom', 'axios']);

test('public entry, CSS Modules và API nội bộ dùng đúng ranh giới', () => {
  assert.deepEqual(checkSource('app/router.jsx', "import { Home } from '../features/home/index.js'"), []);
  assert.deepEqual(checkSource('features/home/pages/Home.jsx', [
    "import '../components/page.module.css'",
    "import { send } from '../api/homeApi.js'",
    "import React from 'react'",
    "import { createRoot } from 'react-dom/client'",
  ].join('\n'), dependencies), []);
  assert.deepEqual(checkSource('features/home/api/homeApi.js', [
    "import { request } from '../../../shared/api/httpClient.js'",
    'fetch(path)',
  ].join('\n'), dependencies), []);
});

test('phát hiện import ngược chiều và import sâu', () => {
  assert.equal(checkSource('shared/ui/Button.jsx', "import '../../app/router.jsx'").length, 1);
  assert.equal(checkSource('features/home/index.js', "export { Router } from '../../app/router.jsx'").length, 1);
  assert.equal(checkSource('features/home/index.js', "export * as quiz from '../quiz/pages/Quiz.jsx'").length, 1);
  assert.equal(checkSource('app/router.jsx', "import('../features/home/api/homeApi.js')").length, 1);
});

test('phát hiện gọi HTTP trực tiếp, import không khai báo hoặc ra ngoài src', () => {
  assert.equal(checkSource('app/main.jsx', "import '../shared/api/httpClient.js'").length, 1);
  assert.equal(checkSource('features/home/pages/Home.jsx', "globalThis.fetch('/path')").length, 1);
  assert.equal(checkSource('features/home/pages/Home.jsx', "import axios from 'axios'", dependencies).length, 1);
  assert.equal(checkSource('app/main.jsx', "import 'unknown-package'", dependencies).length, 1);
  assert.equal(checkSource('app/main.jsx', "import '../../package.json'").length, 1);
  assert.equal(checkSource('app/main.jsx', "import(path)").length, 1);
});

test('bỏ qua chú thích và nội dung chuỗi', () => {
  assert.deepEqual(checkSource('app/main.jsx', [
    "// import 'unknown-package'",
    "/* import(anotherPath) */",
    'const example = "fetch(path)"',
  ].join('\n'), dependencies), []);
});
