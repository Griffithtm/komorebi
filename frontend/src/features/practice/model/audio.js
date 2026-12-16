const assets = import.meta.glob('../assets/audio/*.mp3', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
})

function audioCode(text) {
  if (typeof text !== 'string' || text.length === 0) return null
  return Array.from(text, (letter) => letter.codePointAt(0).toString(16).padStart(5, '0')).join('-')
}

export function sampleAudio(item) {
  const type = item?.kind === 'grammar' ? 'lesson' : item?.kind
  const code = audioCode(item?.glyph)
  return code ? assets['../assets/audio/' + type + '-' + code + '.mp3'] : undefined
}

export async function speakSample(text, { signal } = {}) {
  const synth = globalThis.speechSynthesis
  if (typeof text !== 'string' || !text.trim() || !synth || !globalThis.SpeechSynthesisUtterance || signal?.aborted) return false
  const japaneseVoice = () => synth.getVoices().find(({ lang }) => /^ja(?:-|$)/i.test(lang))
  let voice = japaneseVoice()
  if (!voice) voice = await new Promise((resolve) => {
    const finish = (value) => {
      clearTimeout(timer)
      synth.removeEventListener('voiceschanged', changed)
      signal?.removeEventListener('abort', aborted)
      resolve(value)
    }
    const changed = () => { const found = japaneseVoice(); if (found) finish(found) }
    const aborted = () => finish(null)
    const timer = setTimeout(() => finish(japaneseVoice()), 3000)
    synth.addEventListener('voiceschanged', changed)
    signal?.addEventListener('abort', aborted, { once: true })
    changed()
  })
  if (!voice || signal?.aborted) return false
  synth.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.voice = voice
  utterance.lang = 'ja-JP'
  return new Promise((resolve) => {
    const finish = (played) => { signal?.removeEventListener('abort', abort); resolve(played) }
    const abort = () => { synth.cancel(); finish(false) }
    utterance.onend = () => finish(true)
    utterance.onerror = () => finish(false)
    signal?.addEventListener('abort', abort, { once: true })
    try { synth.speak(utterance) } catch { finish(false) }
  })
}
