import { httpClient } from '../../../shared/api/httpClient.js'

export async function listPublicKana({ script, group, signal }) {
  const query = new URLSearchParams({ script, group })
  const payload = await httpClient('/api/v1/kana?' + query, { signal })
  if (!Array.isArray(payload?.items)) throw new Error('Máy chủ trả bảng Kana không hợp lệ.')

  return payload.items.map((item) => ({
    id: item.id,
    glyph: item.glyph,
    romaji: item.romaji,
    rowNo: item.row_no,
    colNo: item.col_no,
    strokeSvgKey: item.stroke_svg_key,
    kind: 'kana',
  }))
}
