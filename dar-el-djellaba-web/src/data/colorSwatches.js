// خريطة ألوان دار الجلابة والدارجة الجزائرية — تدعم "الاسم" أو "الاسم|#HEX"

export const PRESET_COLORS = [
  { name: 'أسود', hex: '#18181B' },
  { name: 'عنابي', hex: '#6B1228' },
  { name: 'أخضر ملكي', hex: '#0F4C3A' },
  { name: 'أزرق ملكي', hex: '#1D3E9A' },
  { name: 'كحلي', hex: '#14213D' },
  { name: 'أحمر قاني', hex: '#B91C1C' },
  { name: 'بنفسجي', hex: '#4A235A' },
  { name: 'بني شوكولاتة', hex: '#5C3A21' },
  { name: 'أزرق بترولي', hex: '#134E5E' },
  { name: 'زيتوني', hex: '#555D1E' },
  { name: 'وردي بودري', hex: '#C9979E' },
  { name: 'موف بني', hex: '#7A5659' },
  { name: 'رمادي فضي', hex: '#6B7280' },
  { name: 'بيج شامبانيا', hex: '#C8B79E' },
]

const COLOR_HEX_MAP = {
  // أسود
  'أسود': '#18181B',
  'اسود': '#18181B',
  'نوار': '#18181B',
  'noir': '#18181B',
  'black': '#18181B',
  // عنابي / برغندي / بوردو / غرونا
  'عنابي': '#6B1228',
  'برغندي': '#6B1228',
  'بوردو': '#6B1228',
  'غرونا': '#6B1228',
  'قرونا': '#6B1228',
  'bordeaux': '#6B1228',
  'grenat': '#6B1228',
  'burgundy': '#6B1228',
  // أبيض / عاجي / كاسي / بيج شامبانيا
  'أبيض': '#f8fafc',
  'ابيض': '#f8fafc',
  'أبيض عاجي': '#f5f0e6',
  'ابيض عاجي': '#f5f0e6',
  'عاجي': '#f5f0e6',
  'كاسي': '#f5f0e6',
  'بلون كاسي': '#f5f0e6',
  'blanc': '#f8fafc',
  'ivoire': '#f5f0e6',
  'بيج شامبانيا': '#C8B79E',
  'بيج': '#C8B79E',
  'beige': '#C8B79E',
  // بني شوكولاتة / كراميل / كاكاو
  'بني شوكولاتة': '#5C3A21',
  'بني شوكولاته': '#5C3A21',
  'بني': '#5C3A21',
  'بني داكن': '#4a2c18',
  'مارون': '#5C3A21',
  'marron': '#5C3A21',
  'كاكاو': '#5C3A21',
  'cacao': '#5C3A21',
  'كراميل': '#b56d3b',
  'caramel': '#b56d3b',
  // أزرق / كحلي / بترولي / بلو مارين / سماوي / تركواز
  'كحلي': '#14213D',
  'بلو مارين': '#14213D',
  'bleu marine': '#14213D',
  'أزرق ليلي': '#14213D',
  'ازرق ليلي': '#14213D',
  'أزرق ملكي': '#1D3E9A',
  'ازرق ملكي': '#1D3E9A',
  'أزرق': '#1D3E9A',
  'ازرق': '#1D3E9A',
  'أزرق بترولي': '#134E5E',
  'ازرق بترولي': '#134E5E',
  'بترولي': '#134E5E',
  'سماوي': '#7dd3fc',
  'أكوا': '#22d3ee',
  'اكوا': '#22d3ee',
  'تركواز': '#0d9488',
  'تيركواز': '#0d9488',
  'turquoise': '#0d9488',
  // أخضر ملكي / زيتوني / بيستاش
  'أخضر ملكي': '#0F4C3A',
  'اخضر ملكي': '#0F4C3A',
  'أخضر': '#0F4C3A',
  'اخضر': '#0F4C3A',
  'زيتوني': '#555D1E',
  'زيتي': '#555D1E',
  'بيستاش': '#93c572',
  'pistache': '#93c572',
  'نعناعي': '#6ee7b7',
  // وردي بودري / موف بني / بنفسجي
  'وردي بودري': '#C9979E',
  'وردي': '#C9979E',
  'وردي ناعم': '#C9979E',
  'روز': '#C9979E',
  'rose': '#C9979E',
  'موف بني': '#7A5659',
  'موف': '#7A5659',
  'mauve': '#7A5659',
  'بنفسجي': '#4A235A',
  // رمادي فضي / غري
  'رمادي فضي': '#6B7280',
  'رمادي': '#6B7280',
  'غري': '#6B7280',
  'قري': '#6B7280',
  'gris': '#6B7280',
  // أحمر قاني / ذهبي / خردلي
  'أحمر قاني': '#B91C1C',
  'احمر قاني': '#B91C1C',
  'أحمر': '#B91C1C',
  'احمر': '#B91C1C',
  'rouge': '#B91C1C',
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
