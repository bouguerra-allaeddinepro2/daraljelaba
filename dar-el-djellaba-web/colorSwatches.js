// خريطة ألوان دار الجلابة والدارجة الجزائرية — تدعم "الاسم" أو "الاسم|#HEX"

export const PRESET_COLORS = [
  { name: 'أسود', hex: '#1c1917' },
  { name: 'عنابي', hex: '#6b1d45' },
  { name: 'برغندي', hex: '#6b1d45' },
  { name: 'أبيض', hex: '#f8fafc' },
  { name: 'أبيض عاجي', hex: '#f5f0e6' },
  { name: 'بيج', hex: '#d6c3a5' },
  { name: 'بني', hex: '#6b4226' },
  { name: 'كاكاو', hex: '#523426' },
  { name: 'كراميل', hex: '#b56d3b' },
  { name: 'كحلي', hex: '#1e3a5f' },
  { name: 'أزرق ليلي', hex: '#172554' },
  { name: 'أخضر ملكي', hex: '#0f5132' },
  { name: 'وردي', hex: '#e5989b' },
  { name: 'موف', hex: '#7e52a0' },
  { name: 'رمادي', hex: '#6b7280' },
  { name: 'أحمر', hex: '#991b1b' },
  { name: 'ذهبي', hex: '#b8860b' },
  { name: 'خردلي', hex: '#c2920e' },
  { name: 'سماوي', hex: '#7dd3fc' },
  { name: 'تركواز', hex: '#0d9488' },
]

const COLOR_HEX_MAP = {
  // أسود
  'أسود': '#1c1917',
  'اسود': '#1c1917',
  'نوار': '#1c1917',
  'noir': '#1c1917',
  'black': '#1c1917',
  // عنابي / برغندي / بوردو / غرونا
  'عنابي': '#6b1d45',
  'برغندي': '#6b1d45',
  'بوردو': '#6b1d45',
  'غرونا': '#7a1c30',
  'قرونا': '#7a1c30',
  'bordeaux': '#6b1d45',
  'grenat': '#7a1c30',
  'burgundy': '#6b1d45',
  // أبيض / عاجي / كاسي
  'أبيض': '#f8fafc',
  'ابيض': '#f8fafc',
  'أبيض عاجي': '#f5f0e6',
  'ابيض عاجي': '#f5f0e6',
  'عاجي': '#f5f0e6',
  'كاسي': '#f5f0e6',
  'بلون كاسي': '#f5f0e6',
  'blanc': '#f8fafc',
  'ivoire': '#f5f0e6',
  // بيج / كراميل / كاكاو / بني
  'بيج': '#d6c3a5',
  'beige': '#d6c3a5',
  'بني': '#6b4226',
  'بني داكن': '#4a2c18',
  'مارون': '#6b4226',
  'marron': '#6b4226',
  'كاكاو': '#523426',
  'cacao': '#523426',
  'كراميل': '#b56d3b',
  'caramel': '#b56d3b',
  // أزرق / كحلي / بلو مارين / سماوي / تركواز / أكوا
  'كحلي': '#1e3a5f',
  'بلو مارين': '#1e3a5f',
  'bleu marine': '#1e3a5f',
  'أزرق ليلي': '#172554',
  'ازرق ليلي': '#172554',
  'أزرق': '#1d4ed8',
  'ازرق': '#1d4ed8',
  'سماوي': '#7dd3fc',
  'أكوا': '#22d3ee',
  'اكوا': '#22d3ee',
  'تركواز': '#0d9488',
  'تيركواز': '#0d9488',
  'turquoise': '#0d9488',
  // أخضر / بيستاش / نعناعي
  'أخضر ملكي': '#0f5132',
  'اخضر ملكي': '#0f5132',
  'أخضر': '#15803d',
  'اخضر': '#15803d',
  'زيتوني': '#556b2f',
  'بيستاش': '#93c572',
  'pistache': '#93c572',
  'نعناعي': '#6ee7b7',
  // وردي / موف / بنفجسي
  'وردي': '#e5989b',
  'وردي ناعم': '#f2b5b8',
  'روز': '#e5989b',
  'rose': '#e5989b',
  'موف': '#7e52a0',
  'mauve': '#7e52a0',
  'بنفسجي': '#6d28d9',
  // رمادي / غري
  'رمادي': '#6b7280',
  'غري': '#6b7280',
  'قري': '#6b7280',
  'gris': '#6b7280',
  // أحمر / ذهبي / خردلي / موطارد
  'أحمر': '#991b1b',
  'احمر': '#991b1b',
  'rouge': '#991b1b',
  'ذهبي': '#b8860b',
  'دوري': '#b8860b',
  'dore': '#b8860b',
  'خردلي': '#c2920e',
  'موطارد': '#c2920e',
  'moutarde': '#c2920e',
}

export function normalizeColorKey(raw) {
  const base = String(raw || '').split('|')[0]
  return base
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/['’\-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function parseColorToken(raw) {
  const str = String(raw || '').trim()
  if (!str) return { raw: '', name: '', hex: '#6b1d45', isLight: false }
  const parts = str.split('|')
  const name = parts[0].trim()
  const explicitHex = parts[1]?.trim()
  let hex = ''
  if (explicitHex && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(explicitHex)) {
    hex = explicitHex.toLowerCase()
  } else {
    const key = normalizeColorKey(name)
    hex = COLOR_HEX_MAP[name.toLowerCase()] || COLOR_HEX_MAP[key] || '#8b6f7e'
  }
  const cleanHex =
    hex.length === 4
      ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
      : hex
  const r = parseInt(cleanHex.slice(1, 3), 16) || 0
  const g = parseInt(cleanHex.slice(3, 5), 16) || 0
  const b = parseInt(cleanHex.slice(5, 7), 16) || 0
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return { raw: str, name, hex: cleanHex, isLight: luminance > 0.72 }
}

export function resolveColorImage(colorImages, color) {
  if (!colorImages || typeof colorImages !== 'object' || !color) return ''
  const targetRaw = String(color).trim()
  const targetName = targetRaw.split('|')[0].trim()
  const targetKey = normalizeColorKey(targetRaw)

  if (typeof colorImages[targetRaw] === 'string' && colorImages[targetRaw]) {
    return colorImages[targetRaw]
  }
  if (typeof colorImages[targetName] === 'string' && colorImages[targetName]) {
    return colorImages[targetName]
  }
  for (const [k, url] of Object.entries(colorImages)) {
    if (typeof url === 'string' && url && normalizeColorKey(k) === targetKey) {
      return url
    }
  }
  return ''
}

export function isColorOutOfStock(outOfStockColors, color) {
  if (!Array.isArray(outOfStockColors) || outOfStockColors.length === 0 || !color) {
    return false
  }
  const targetKey = normalizeColorKey(color)
  if (!targetKey) return false
  return outOfStockColors.some((c) => normalizeColorKey(c) === targetKey)
}

export function getFirstAvailableColor(colors, outOfStockColors) {
  if (!Array.isArray(colors) || colors.length === 0) return ''
  const available = colors.find((c) => !isColorOutOfStock(outOfStockColors, c))
  return available || colors[0] || ''
}
