// Vercel Serverless Function — فحص صحة الموقع + Supabase + Anderson API (+ Meta Ads) — مستقل ذاتياً 100%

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

function getAlgeriaDateParts() {
  const now = new Date()
  const dateStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Algiers',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
  const timeStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Algiers',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now)
  return { dateStr, timeStr, fullStr: `${dateStr} ${timeStr}` }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 5500) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const start = Date.now()
  try {
    const res = await fetch(url, { ...options, signal: controller.signal })
    return { res, ms: Date.now() - start }
  } finally {
    clearTimeout(timer)
  }
}

async function sendAlert(key, title, details) {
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
  const text = [
    `🚨 <b>${escapeHtml(title)}</b>`,
    `📍 المصدر: المراقبة التلقائية (/api/health-check)`,
    `🕒 الوقت: ${escapeHtml(getAlgeriaDateParts().fullStr)}`,
    details ? `📝 التفاصيل: <code>${escapeHtml(String(details).slice(0, 300))}</code>` : '',
  ]
    .filter(Boolean)
    .join('\n')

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
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' })
  }

  const hostHint = String(req.headers?.host || '').split(':')[0]
  const siteUrl = String(
    process.env.SITE_URL ||
      (hostHint ? `https://${hostHint}` : '') ||
      'https://dar-el-djellaba-web.vercel.app'
  )
    .trim()
    .replace(/\/+$/, '')

  const sbUrl = String(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '')
  const sbKey = String(
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      ''
  ).trim()
  const storeId = String(process.env.STORE_ID || process.env.VITE_STORE_ID || 'dar-djellaba-bba').trim()
  const andersonToken = String(process.env.ANDERSON_API_TOKEN || '').trim()
  const andersonBase = String(
    process.env.ANDERSON_API_BASE || 'https://anderson-ecommerce.ecotrack.dz'
  )
    .trim()
    .replace(/\/+$/, '')
  const metaToken = String(process.env.META_ACCESS_TOKEN || '').trim()
  const metaAdAccountId = String(process.env.META_AD_ACCOUNT_ID || '').trim().replace(/^act_/, '')

  const checks = await Promise.all([
    (async () => {
      try {
        const { res: r, ms } = await fetchWithTimeout(siteUrl, { method: 'HEAD' }, 5000)
        return { name: 'الموقع', key: 'website', ok: r.ok || r.status === 405, status: r.status, ms, required: true }
      } catch (err) {
        return { name: 'الموقع', key: 'website', ok: false, error: err?.message || 'فشل الاتصال', required: true }
      }
    })(),
    (async () => {
      if (!sbUrl || !sbKey) {
        return { name: 'Supabase', key: 'supabase', ok: false, skipped: true, error: 'غير مضبوط', required: false }
      }
      try {
        const { res: r, ms } = await fetchWithTimeout(
          `${sbUrl}/rest/v1/rpc/get_public_catalog`,
          {
            method: 'POST',
            headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ p_store_id: storeId, p_include_unpublished: false }),
          },
          5500
        )
        if (!r.ok) return { name: 'Supabase', key: 'supabase', ok: false, status: r.status, ms, required: true }
        const data = await r.json().catch(() => [])
        return { name: 'Supabase', key: 'supabase', ok: true, status: r.status, ms, count: Array.isArray(data) ? data.length : undefined, required: true }
      } catch (err) {
        return { name: 'Supabase', key: 'supabase', ok: false, error: err?.message || 'فشل الاتصال', required: true }
      }
    })(),
    (async () => {
      if (!andersonToken) {
        return { name: 'Anderson API', key: 'anderson', ok: true, skipped: true, note: 'التوكن غير مضاف في Vercel', required: false }
      }
      try {
        const { res: r, ms } = await fetchWithTimeout(
          `${andersonBase}/api/v1/get/communes?wilaya_id=34`,
          { headers: { Authorization: `Bearer ${andersonToken}`, Accept: 'application/json' } },
          5500
        )
        return { name: 'Anderson API', key: 'anderson', ok: r.ok, status: r.status, ms, required: true }
      } catch (err) {
        return { name: 'Anderson API', key: 'anderson', ok: false, error: err?.message || 'فشل الاتصال', required: true }
      }
    })(),
    (async () => {
      if (!metaToken || !metaAdAccountId) {
        return { name: 'Meta Ads', key: 'meta_ads', ok: true, skipped: true, note: 'اختياري (غير مهيأ)', required: false }
      }
      try {
        const url = `https://graph.facebook.com/v20.0/act_${encodeURIComponent(metaAdAccountId)}?fields=account_status,name&access_token=${encodeURIComponent(metaToken)}`
        const { res: r, ms } = await fetchWithTimeout(url, {}, 5500)
        const data = await r.json().catch(() => ({}))
        if (!r.ok || data?.error) {
          return { name: 'Meta Ads', key: 'meta_ads', ok: false, status: r.status, ms, error: data?.error?.message || `HTTP ${r.status}`, required: false }
        }
        const active = Number(data?.account_status) === 1
        return { name: 'Meta Ads', key: 'meta_ads', ok: active, status: r.status, ms, note: active ? 'الحساب الإعلاني نشط' : `حالة الحساب: ${data?.account_status}`, required: true }
      } catch (err) {
        return { name: 'Meta Ads', key: 'meta_ads', ok: false, error: err?.message || 'فشل فحص Meta Ads', required: false }
      }
    })(),
  ])

  const failedRequired = checks.filter((c) => c.required && !c.ok)
  const report = {
    ok: failedRequired.length === 0,
    checks,
    failedCount: failedRequired.length,
    checkedAt: getAlgeriaDateParts().fullStr,
  }

  const shouldAlert = req.query?.alert === '1' || req.query?.alert === 'true'
  if (!report.ok && shouldAlert) {
    const failedNames = failedRequired.map((c) => c.name).join('، ')
    await sendAlert(
      `health:${failedNames}`,
      `توقّف / عطل في: ${failedNames}`,
      failedRequired.map((c) => `${c.name}: ${c.error || `HTTP ${c.status}`}`).join(' | ')
    )
  }

  if (req.method === 'HEAD') return res.status(report.ok ? 200 : 503).end()
  return res.status(report.ok ? 200 : 503).json(report)
}
