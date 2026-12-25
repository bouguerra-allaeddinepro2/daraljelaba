export function formatDZD(value) {
  const num = Number(value) || 0
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(Math.round(num))
  return `${formatted} DZD`
}

export function normalizeDzPhone(input) {
  const digits = String(input || '').replace(/[^0-9]/g, '')
  if (digits.startsWith('213') && digits.length === 12) {
    return '0' + digits.slice(3)
  }
  return digits
}

export function isValidDzPhone(input) {
  const clean = normalizeDzPhone(input)
  return /^0[567][0-9]{8}$/.test(clean)
}

export function getWhatsAppNumber() {
  const raw = String(import.meta.env.VITE_WHATSAPP_NUMBER || '213559216976').replace(/[^0-9]/g, '')
  if (raw.startsWith('0') && raw.length === 10) return '213' + raw.slice(1)
  return raw || '213559216976'
}

export function buildWhatsAppUrl(message) {
  const num = getWhatsAppNumber()
  return `https://wa.me/${num}?text=${encodeURIComponent(message || '')}`
}

export function formatPiecesArabic(qty) {
  const n = Math.max(0, Math.floor(Number(qty) || 0))
  if (n === 0) return 'نفذت الكمية'
  if (n === 1) return 'قطعة واحدة'
  if (n === 2) return 'قطعتان'
  if (n <= 10) return `${n} قطع`
  return `${n} قطعة`
}

export function normalizeFrKey(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’\-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function normalizeArSearch(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/['’\-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function normalizeFrCompact(str) {
  return normalizeFrKey(str)
    .replace(/[\s'’\-_]/g, '')
    .replace(/(.)\1+/g, '$1')
}

