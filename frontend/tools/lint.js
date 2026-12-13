import { readdir, readFile } from 'node:fs/promises'
import { relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { transformWithOxc } from 'vite'
import { tokensOf } from './check-architecture.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const source = new URL('../src/', import.meta.url)
const files = await readdir(source, { recursive: true, withFileTypes: true })
const failures = []
let checked = 0

for (const file of files) {
  if (!file.isFile() || !/\.(?:js|jsx|css)$/.test(file.name)) continue
  const path = file.parentPath + '/' + file.name
  const name = relative(root, path).replaceAll('\\', '/')
  const code = await readFile(path, 'utf8')
  checked += 1

  if (file.name.endsWith('.css')) {
    const css = code.replace(/\/\*[\s\S]*?\*\//g, '')
    const rawColor = /#[0-9a-f]{3,8}(?![\w-])|\b(?:rgba?|hsla?|oklch|oklab|color-mix)\(/i
    if (name !== 'src/styles/tokens.css' && rawColor.test(css)) {
      failures.push(name + ': định nghĩa giá trị màu ở tokens.css')
    }
    continue
  }

  try {
    await transformWithOxc(code, path)
  } catch (error) {
    failures.push(name + ': ' + error.message)
  }

  const tokens = tokensOf(code)
  if (tokens.some((token, index) =>
    token === 'debugger' ||
    (token === 'console' && tokens[index + 1] === '.' && tokens[index + 2] === 'log'),
  )) {
    failures.push(name + ': bỏ console.log hoặc debugger')
  }
}

if (failures.length > 0) {
  console.error(failures.join('\n'))
  process.exitCode = 1
} else {
  console.info('Lint đạt (' + checked + ' tệp JS, JSX và CSS).')
}
