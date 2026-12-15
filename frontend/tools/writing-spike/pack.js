// Rebuild server-owned KanjiVG points; no runtime XML, URLs or frontend deployment dependency.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resample, sampleSvgPath } from './grader.js'

const directory = new URL('../../src/features/practice/assets/strokes/', import.meta.url)
const resources = {}
for (const file of readdirSync(directory).filter((name) => name.endsWith('.svg')).sort()) {
  const svg = readFileSync(new URL(file, directory), 'utf8')
  const box = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg)
  if (!box) throw new Error('Unsupported viewBox: ' + file)
  const paths = [...svg.matchAll(/<path\b[^>]*\bid="kvg:[^"]+-s\d+"[^>]*\bd="([^"]+)"/g)]
  if (!paths.length) throw new Error('No strokes: ' + file)
  resources['kanjivg/' + file] = paths.map((p) => resample(sampleSvgPath(p[1], +box[1], +box[2])))
}
writeFileSync(new URL('../../../backend/src/Komorebi.Infrastructure/Practice/writing-references.json', import.meta.url), JSON.stringify(resources))
