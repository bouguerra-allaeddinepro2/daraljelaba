// خريطة الألوان الفعلية لجلابات دار الجلابة (تعرض اللون الحقيقي في الموقع ولوحة الإدارة)
export const PRESET_COLORS = [
  { name: 'أسود', hex: '#18181B' },
  { name: 'عنابي', hex: '#6D1A2B' },
  { name: 'برغندي', hex: '#5B1633' },
  { name: 'كحلي', hex: '#1E3A5F' },
  { name: 'أخضر ملكي', hex: '#0F6B46' },
  { name: 'زيتي', hex: '#556B2F' },
  { name: 'بيج', hex: '#D6C2A3' },
  { name: 'أبيض', hex: '#FFFFFF' },
  { name: 'أبيض عاجي', hex: '#F6F1E3' },
  { name: 'وردي', hex: '#D97B93' },
  { name: 'رمادي', hex: '#6B7280' },
  { name: 'بني', hex: '#6F4E37' },
  { name: 'موف', hex: '#7E578E' },
  { name: 'أزرق ليلي', hex: '#1B2A4A' },
  { name: 'أحمر', hex: '#B42318' },
  { name: 'ذهبي', hex: '#C59B27' },
  { name: 'خردلي', hex: '#C69214' },
  { name: 'سماوي', hex: '#6CA6CD' },
  { name: 'تركواز', hex: '#1E8A8A' },
]

const COLOR_LOOKUP = Object.fromEntries(
  PRESET_COLORS.map((c) => [c.name.trim().toLowerCase(), c.hex])
)

// أسماء بديلة شائعة بالدارجة/العربية
const EXTRA_ALIASES = {
  'اسود': '#18181B',
  'أخضر': '#1B7A4B',
  'اخضر': '#1B7A4B',
  'اخضر ملكي': '#0F6B46',
  'أزرق': '#1D4ED8',
  'ازرق': '#1D4ED8',
  'أزرق ملكي': '#1D4ED8',
  'ازرق ملكي': '#1D4ED8',
  'ازرق ليلي': '#1B2A4A',
  'ابيض': '#FFFFFF',
  'ابيض عاجي': '#F6F1E3',
  'عاجي': '#F6F1E3',
  'كريمي': '#F3E8D2',
  'بني داكن': '#4A3222',
  'شوكولاتة': '#4E342E',
  'جملي': '#B5835A',
  'وردي ناعم': '#E9A8B8',
  'زهري': '#DF7A9A',
  'فوشيا': '#C2185B',
  'بنفسجي': '#6B3FA0',
  'باذنجاني': '#4C1D42',
  'رصاصي': '#7A8088',
  'فضي': '#B8BEC6',
  'نحاسي': '#B87333',
  'برتقالي': '#D96B27',
  'مرجاني': '#E06D5B',
  'أصفر': '#E3B321',
  'اصفر': '#E3B321',
  'نعناعي': '#7BC4A4',
  'اخضر مائي': '#5BA8A0',
}

export function getColorHex(colorName) {
  const raw = String(colorName || '').trim()
  if (!raw) return '#8B7B80'

  // إذا كان اللون مرفقاً بكود HEX مباشر: "الاسم|#HEX"
  if (raw.includes('|')) {
    const parts = raw.split('|')
    const maybeHex = (parts[1] || '').trim()
    if (/^#[0-9a-fA-F]{3,6}$/.test(maybeHex)) return maybeHex
  }

  // إذا كان المستخدم كتب كود HEX مباشرة
  if (/^#[0-9a-fA-F]{3,6}$/.test(raw)) return raw

  const key = raw.toLowerCase()
  if (COLOR_LOOKUP[key]) return COLOR_LOOKUP[key]
  if (EXTRA_ALIASES[key]) return EXTRA_ALIASES[key]

  // بحث جزئي داخل الاسم (مثل: "كحلي غامق"، "وردي فاتح")
  for (const [k, hex] of Object.entries({ ...COLOR_LOOKUP, ...EXTRA_ALIASES })) {
    if (key.includes(k)) return hex
  }

  return '#7D6E74'
}

export function getColorDisplayName(colorName) {
  const raw = String(colorName || '').trim()
  return raw.includes('|') ? raw.split('|')[0].trim() : raw
}

export function isLightHex(hex) {
  const clean = String(hex || '').replace('#', '')
  if (clean.length !== 6) return false
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.72
}
