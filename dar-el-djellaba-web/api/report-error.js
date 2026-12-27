// Vercel Serverless Function — استقبال تنبيهات أخطاء الموقع وإرسالها إلى Telegram (مستقل ذاتياً 100%)

const ALERT_COOLDOWN_MS = 5 * 60 * 1000
const lastAlertSent = new Map()

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .trim()
}

function cleanText(value, maxLen = 180) {
  return String(value ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, maxLen)
}

function getAlgeriaTimeStr() {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Algiers',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date())
}

async function sendTelegramAlert({ key, title, details = '', source = 'الموقع', level = 'error' }) {
  const botToken = String(process.env.TELEGRAM_BOT_TOKEN || '').trim()
  const chatIds = String(process.env.TELEGRAM_CHAT_ID || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
  if (!botToken || !chatIds.length) return { ok: false, skipped: true }

  const dedupeKey = String(key || `${source}:${title}`).slice(0, 120)
  const now = Date.now()
  if (now - (lastAlertSent.get(dedupeKey) || 0) < ALERT_COOLDOWN_MS) {
    return { ok: false, throttled: true }
  }
  lastAlertSent.set(dedupeKey, now)

  const rawThread = String(process.env.TELEGRAM_ALERTS_THREAD_ID || '').trim()
  const threadId = rawThread && /^\d+$/.test(rawThread) ? Number(rawThread) : undefined
  const icon = level === 'warn' ? '⚠️' : '🚨'
  const text = [
    `${icon} <b>${escapeHtml(title)}</b>`,
    `📍 المصدر: ${escapeHtml(source)}`,
    `🕒 الوقت: ${escapeHtml(getAlgeriaTimeStr())}`,
    details ? `📝 التفاصيل: <code>${escapeHtml(cleanText(details, 300))}</code>` : '',
  ]
    .filter(Boolean)
    .join('\n')

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 6000)
  try {
    const results = await Promise.allSettled(
      chatIds.map((chatId) => {
        const body = { chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }
        if (threadId) body.message_thread_id = threadId
        return fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify(body),
        }).then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`)
          return true
        })
      })
    )
    const sent = results.filter((r) => r.status === 'fulfilled').length
    return { ok: sent > 0, sent }
  } catch (err) {
    return { ok: false, error: err?.message || 'Telegram send failed' }
  } finally {
    clearTimeout(timer)
  }
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8')

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' })
  }

  const body =
    req.body && typeof req.body === 'object'
      ? req.body
      : (() => {
          try {
            return JSON.parse(String(req.body || '{}'))
          } catch {
            return {}
          }
        })()

  const source = cleanText(body.source || 'الموقع', 60)
  const title = cleanText(body.title || 'خطأ في الموقع', 100)
  const details = cleanText(body.details || '', 260)
  const key = cleanText(body.key || `${source}:${title}`, 100)

  const result = await sendTelegramAlert({
    key,
    title,
    details,
    source,
    level: body.level === 'warn' ? 'warn' : 'error',
  })

  return res.status(200).json({ ok: true, alert: result })
}
