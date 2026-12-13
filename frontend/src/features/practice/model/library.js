export const kanaGroups = [
  { id: 'basic', label: 'Âm cơ bản', rows: [
    ['A', ['あいうえお', 'アイウエオ', 'a i u e o']],
    ['K', ['かきくけこ', 'カキクケコ', 'ka ki ku ke ko']],
    ['S', ['さしすせそ', 'サシスセソ', 'sa shi su se so']],
    ['T', ['たちつてと', 'タチツテト', 'ta chi tsu te to']],
    ['N', ['なにぬねの', 'ナニヌネノ', 'na ni nu ne no']],
    ['H', ['はひふへほ', 'ハヒフヘホ', 'ha hi fu he ho']],
    ['M', ['まみむめも', 'マミムメモ', 'ma mi mu me mo']],
    ['Y', ['やゆよ', 'ヤユヨ', 'ya yu yo']],
    ['R', ['らりるれろ', 'ラリルレロ', 'ra ri ru re ro']],
    ['W', ['わを', 'ワヲ', 'wa wo']],
    ['N cuối', ['ん', 'ン', 'n']],
  ] },
  { id: 'voiced', label: 'Âm có dấu', rows: [
    ['G', ['がぎぐげご', 'ガギグゲゴ', 'ga gi gu ge go']],
    ['Z', ['ざじずぜぞ', 'ザジズゼゾ', 'za ji zu ze zo']],
    ['D', ['だぢづでど', 'ダヂヅデド', 'da ji zu de do']],
    ['B', ['ばびぶべぼ', 'バビブベボ', 'ba bi bu be bo']],
    ['P', ['ぱぴぷぺぽ', 'パピプペポ', 'pa pi pu pe po']],
  ] },
  { id: 'combined', label: 'Âm ghép', rows: [
    ['K', ['きゃ きゅ きょ', 'キャ キュ キョ', 'kya kyu kyo']],
    ['S', ['しゃ しゅ しょ', 'シャ シュ ショ', 'sha shu sho']],
    ['C', ['ちゃ ちゅ ちょ', 'チャ チュ チョ', 'cha chu cho']],
    ['N', ['にゃ にゅ にょ', 'ニャ ニュ ニョ', 'nya nyu nyo']],
    ['H', ['ひゃ ひゅ ひょ', 'ヒャ ヒュ ヒョ', 'hya hyu hyo']],
    ['M', ['みゃ みゅ みょ', 'ミャ ミュ ミョ', 'mya myu myo']],
    ['R', ['りゃ りゅ りょ', 'リャ リュ リョ', 'rya ryu ryo']],
    ['G', ['ぎゃ ぎゅ ぎょ', 'ギャ ギュ ギョ', 'gya gyu gyo']],
    ['J', ['じゃ じゅ じょ', 'ジャ ジュ ジョ', 'ja ju jo']],
    ['B', ['びゃ びゅ びょ', 'ビャ ビュ ビョ', 'bya byu byo']],
    ['P', ['ぴゃ ぴゅ ぴょ', 'ピャ ピュ ピョ', 'pya pyu pyo']],
  ] },
]

export function kanaRows(groupId, script) {
  const group = kanaGroups.find(({ id }) => id === groupId)
  const column = script === 'katakana' ? 1 : 0
  return group.rows.map(([label, row]) => ({
    label,
    items: (group.id === 'combined' ? row[column].split(' ') : Array.from(row[column]))
      .map((glyph, index) => ({
        id: glyph,
        glyph,
        romaji: row[2].split(' ')[index],
        kind: 'kana',
        script,
        level: 'N5',
        countsForMastery: group.id !== 'combined',
        group: group.id,
      })),
  }))
}

export const kana = ['hiragana', 'katakana'].flatMap((script) =>
  kanaGroups.flatMap(({ id }) => kanaRows(id, script).flatMap(({ items }) => items)),
)

export const kanji = [
  ['日', 'ngày', 'N5'], ['月', 'tháng', 'N5'], ['火', 'lửa', 'N5'], ['水', 'nước', 'N5'],
  ['木', 'cây', 'N5'], ['土', 'đất', 'N5'], ['山', 'núi', 'N5'], ['川', 'sông', 'N5'],
  ['人', 'người', 'N5'], ['口', 'miệng', 'N5'], ['目', 'mắt', 'N5'], ['手', 'tay', 'N5'],
  ['左', 'trái', 'N5'], ['右', 'phải', 'N5'], ['先', 'trước', 'N5'], ['生', 'sinh', 'N5'],
  ['上', 'trên', 'N5'], ['下', 'dưới', 'N5'], ['中', 'giữa', 'N5'], ['本', 'sách', 'N5'],
  ['世', 'đời', 'N4'], ['界', 'giới', 'N4'], ['楽', 'vui', 'N4'], ['道', 'đường', 'N4'],
  ['旅', 'chuyến đi', 'N4'], ['駅', 'nhà ga', 'N4'], ['朝', 'buổi sáng', 'N4'], ['泳', 'bơi', 'N4'],
  ['音', 'âm', 'N4'], ['読', 'đọc', 'N4'], ['写', 'sao chép', 'N4'], ['台', 'bệ', 'N4'],
  ['起', 'thức dậy', 'N4'], ['映', 'chiếu', 'N4'], ['親', 'cha mẹ', 'N4'], ['色', 'màu sắc', 'N4'],
  ['春', 'mùa xuân', 'N4'], ['夏', 'mùa hè', 'N4'], ['秋', 'mùa thu', 'N4'], ['冬', 'mùa đông', 'N4'],
].map(([glyph, meaning, level]) => ({ id: glyph, glyph, meaning, level, kind: 'kanji' }))

export const words = [
  ['日本語','にほんご','tiếng Nhật','N5'], ['学校','がっこう','trường học','N5'],
  ['先生','せんせい','giáo viên','N5'], ['学生','がくせい','học sinh','N5'],
  ['入口','いりぐち','lối vào','N5'], ['出口','でぐち','lối ra','N5'],
  ['毎日','まいにち','mỗi ngày','N5'], ['今日','きょう','hôm nay','N5'],
  ['名前','なまえ','tên','N5'], ['家族','かぞく','gia đình','N5'],
  ['電話','でんわ','điện thoại','N5'], ['電車','でんしゃ','tàu điện','N5'],
  ['水曜日','すいようび','thứ Tư','N5'], ['月曜日','げつようび','thứ Hai','N5'],
  ['火曜日','かようび','thứ Ba','N5'], ['木曜日','もくようび','thứ Năm','N5'],
  ['朝','あさ','buổi sáng','N5'], ['手','て','tay','N5'], ['本','ほん','quyển sách','N5'],
  ['店','みせ','cửa tiệm','N5'],
  ['世界','せかい','thế giới','N4'], ['会議','かいぎ','cuộc họp','N4'],
  ['外国','がいこく','nước ngoài','N4'], ['教室','きょうしつ','phòng học','N4'],
  ['山道','やまみち','đường núi','N4'], ['料理','りょうり','món ăn','N4'],
  ['図書館','としょかん','thư viện','N4'], ['散歩','さんぽ','đi dạo','N4'],
  ['切符','きっぷ','vé','N4'], ['夏休み','なつやすみ','kỳ nghỉ hè','N4'],
  ['病院','びょういん','bệnh viện','N4'], ['写真','しゃしん','ảnh chụp','N4'],
  ['服','ふく','quần áo','N4'], ['駅前','えきまえ','trước ga','N4'],
  ['海岸','かいがん','bờ biển','N4'], ['手紙','てがみ','thư tay','N4'],
  ['音楽','おんがく','âm nhạc','N4'], ['駐車','ちゅうしゃ','đỗ xe','N4'],
  ['運転','うんてん','lái xe','N4'], ['新聞','しんぶん','báo','N4'],
].map(([glyph, reading, meaning, level]) => ({ id: glyph, glyph, reading, meaning, level, kind: 'word' }))

export const grammar = [
  { id: 'n5-wa-desu', kind: 'grammar', level: 'N5', glyph: '〜は〜です', title: 'Giới thiệu và xác định sự vật',
    description: 'Trợ từ は nêu chủ đề. です kết thúc câu danh từ một cách lịch sự.',
    example: ['私', 'わたし', 'は学生です。'], translation: 'Tôi là học sinh.',
    choice: { prompt: 'わたし（　）学生です。', options: ['を', 'は', 'に', 'で'], answer: 'は' },
    order: ['わたし', 'は', '学生', 'です'] },
  { id: 'n5-no', kind: 'grammar', level: 'N5', glyph: '〜の〜', title: 'Nói về sở hữu',
    description: 'Nối hai danh từ bằng の để chỉ sở hữu hoặc mối quan hệ.',
    example: ['先生', 'せんせい', 'の本です。'], translation: 'Đây là sách của giáo viên.',
    choice: { prompt: 'これは先生（　）本です。', options: ['を', 'が', 'の', 'に'], answer: 'の' },
    order: ['これ', 'は', '先生', 'の', '本', 'です'] },
  { id: 'n4-tari', kind: 'grammar', level: 'N4', glyph: '〜たり〜たりする', title: 'Liệt kê vài hành động tiêu biểu',
    description: 'Dùng thể quá khứ ngắn của động từ và り để nêu vài ví dụ. Kết thúc bằng する hoặc します.',
    example: ['本', 'ほん', 'を読んだり、映画を見たりします。'], translation: 'Tôi làm những việc như đọc sách, xem phim.',
    choice: { prompt: '休みの日は、読んだり書いたり（　）。', options: ['です', 'います', 'に', 'します'], answer: 'します' },
    order: ['読んだり', '書いたり', 'し', 'ます'] },
  { id: 'n4-koto', kind: 'grammar', level: 'N4', glyph: '〜ことができる', title: 'Nói về khả năng',
    description: 'Động từ thể từ điển + ことができます diễn đạt khả năng làm một việc.',
    example: ['日本語', 'にほんご', 'で話すことができます。'], translation: 'Tôi có thể nói bằng tiếng Nhật.',
    choice: { prompt: '日本語で話す（　）ができます。', options: ['とき', 'こと', 'まで', 'から'], answer: 'こと' },
    order: ['話す', 'こと', 'が', 'でき', 'ます'] },
]

export const languages = [
  { id: 'long', title: 'Trường âm', detail: 'Giữ nguyên âm thêm một nhịp. Độ dài có thể đổi nghĩa.',
    examples: [{ glyph: 'おばさん', meaning: 'cô, dì' }, { glyph: 'おばあさん', meaning: 'bà' }] },
  { id: 'pause', title: 'Âm ngắt っ', detail: 'Ngừng một nhịp ngay trước phụ âm tiếp theo.',
    examples: [{ glyph: 'さか', meaning: 'dốc' }, { glyph: 'さっか', meaning: 'tác giả' }] },
  { id: 'nasal', title: 'Âm mũi ん', detail: 'Âm ん chiếm một nhịp. Miệng sẽ chuyển vị trí tùy âm đi sau.',
    examples: [{ glyph: 'ほん', meaning: 'sách' }, { glyph: 'こんにちは', meaning: 'xin chào' }] },
]

export const items = [...kana.filter((item) => item.countsForMastery), ...kanji, ...words, ...grammar]

export function itemKey(item) {
  return item.kind + ':' + item.id
}
