// Vercel Serverless Function — وسيط آمن لجلب كل بلديات أندرسن / EcoTrack (مستقل ذاتياً 100%)
// يقرأ المفتاح من Vercel Environment Variables فقط (ANDERSON_API_TOKEN) ولا يكشفه للمتصفح أبداً.

const ALERT_COOLDOWN_MS = 5 * 60 * 1000
const lastAlertSent = new Map()

async function notifyAndersonError(key, details) {
  const botToken = String(process.env.TELEGRAM_BOT_TOKEN || '').trim()
  const chatIds = String(process.env.TELEGRAM_CHAT_ID || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
  if (!botToken || !chatIds.length) return
  const now = Date.now()
  if (now - (lastAlertSent.get(key) || 0) < ALERT_COOLDOWN_MS) return
  lastAlertSent.set(key, now)

  const rawThread = String(process.env.TELEGRAM_ALERTS_THREAD_ID || '').trim()
  const threadId = rawThread && /^\d+$/.test(rawThread) ? Number(rawThread) : undefined
  const text = `🚨 <b>عطل في API التوصيل (Anderson)</b>\n📍 المصدر: /api/communes\n📝 التفاصيل: <code>${String(details).replace(/</g, '&lt;').slice(0, 260)}</code>`

  await Promise.allSettled(
    chatIds.map((chatId) => {
      const body = { chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }
      if (threadId) body.message_thread_id = threadId
      return fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
    })
  )
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8')

  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' })
  }

  const rawWilaya = req.query?.wilaya_id
  const wid = parseInt(String(rawWilaya || ''), 10)
  if (!wid || wid < 1 || wid > 58) {
    return res.status(400).json({ ok: false, error: 'Invalid wilaya_id (1..58)' })
  }

  const token = String(process.env.ANDERSON_API_TOKEN || '').trim()
  if (!token) {
    return res.status(503).json({
      ok: false,
      notConfigured: true,
      error: 'ANDERSON_API_TOKEN is not configured on Vercel',
    })
  }

  const baseUrl = String(
    process.env.ANDERSON_API_BASE || 'https://anderson-ecommerce.ecotrack.dz'
  )
    .trim()
    .replace(/\/+$/, '')

  try {
    const upstream = await fetch(`${baseUrl}/api/v1/get/communes?wilaya_id=${wid}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    })

    if (!upstream.ok) {
      await notifyAndersonError(`anderson-http-${upstream.status}`, `HTTP ${upstream.status} (wilaya_id=${wid})`).catch(() => {})
      return res.status(502).json({
        ok: false,
        error: `Anderson API returned HTTP ${upstream.status}`,
      })
    }

    const data = await upstream.json()
    const rawList = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : []

    const communes = rawList
      .filter((c) => c && c.is_active !== 0 && String(c.nom || '').trim())
      .map((c) => ({
        name: String(c.nom).trim(),
        codePostal: String(c.code_postal || '').trim(),
        hasStopDesk: Number(c.has_stop_desk) === 1,
      }))
      .sort((a, b) => Number(b.hasStopDesk) - Number(a.hasStopDesk) || a.name.localeCompare(b.name))

    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800')
    return res.status(200).json({ ok: true, wilaya_id: wid, count: communes.length, communes })
  } catch (err) {
    await notifyAndersonError('anderson-unreachable', err?.message || `wilaya_id=${wid}`).catch(() => {})
    return res.status(502).json({ ok: false, error: 'Failed to reach Anderson API' })
  }
}
