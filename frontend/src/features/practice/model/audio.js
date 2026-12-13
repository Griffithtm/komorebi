const assets = import.meta.glob('../assets/audio/*.mp3', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
})

function audioCode(text) {
  return Array.from(text, (letter) => letter.codePointAt(0).toString(16).padStart(5, '0')).join('-')
}

export function sampleAudio(item) {
  const type = item.kind === 'grammar' ? 'lesson' : item.kind
  return assets['../assets/audio/' + type + '-' + audioCode(item.glyph) + '.mp3']
}

export function speakSample(text) {
  if (!globalThis.speechSynthesis || !globalThis.SpeechSynthesisUtterance) return false
  const voice = speechSynthesis.getVoices().find(({ lang }) => /^ja(?:-|$)/i.test(lang))
  if (!voice) return false
  speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.voice = voice
  utterance.lang = 'ja-JP'
  speechSynthesis.speak(utterance)
  return true
}
