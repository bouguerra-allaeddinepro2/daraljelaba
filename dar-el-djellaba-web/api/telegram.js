// Shared server-side helpers for Dar El Djellaba Telegram monitoring & admin commands.
// Note: Files inside /api/_lib/ are not exposed as public Vercel routes.

const ALERT_COOLDOWN_MS = 5 * 60 * 1000 // 5 minutes per alert key
const lastAlertSent = new Map()

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .trim()
}

export function cleanText(value, maxLen = 180) {
  return String(value ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, maxLen)
}

export function formatDA(value) {
  const n = Math.round(Number(value) || 0)
  return `${n.toLocaleString('en-US')} DA`
}

export function getAlgeriaDateParts() {
  const now = new Date()
  const dateStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Algiers',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now) // YYYY-MM-DD
  const timeStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Algiers',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now)
  return { dateStr, timeStr, fullStr: `${dateStr} ${timeStr}` }
}

export function getTelegramConfig() {
  const botToken = String(process.env.TELEGRAM_BOT_TOKEN || '').trim()
  const chatIds = String(process.env.TELEGRAM_CHAT_ID || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
  const rawThread = String(process.env.TELEGRAM_ALERTS_THREAD_ID || '').trim()
  const alertsThreadId = rawThread && /^\d+$/.test(rawThread) ? Number(rawThread) : undefined
  return { botToken, chatIds, alertsThreadId }
}

export function getSupabaseServerConfig() {
  const url = String(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '')
  const serviceKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()
  const anonKey = String(process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim()
  const storeId = String(process.env.STORE_ID || process.env.VITE_STORE_ID || 'dar-djellaba-bba').trim()
  return { url, serviceKey, anonKey, readKey: serviceKey || anonKey, storeId }
}

export async function sendTelegramMessage({ text, chatId, threadId, replyMarkup }) {
  const { botToken, chatIds } = getTelegramConfig()
  const targets = chatId ? [String(chatId)] : chatIds
  if (!botToken || !targets.length) {
    return { ok: false, skipped: true, sent: 0 }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 6000)

  try {
    const results = await Promise.allSettled(
      targets.map((targetId) => {
        const body = {
          chat_id: targetId,
          text,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }
        if (threadId) body.message_thread_id = Number(threadId)
        if (replyMarkup) body.reply_markup = replyMarkup

        return fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify(body),
        }).then(async (r) => {
          const data = await r.json().catch(() => ({}))
          if (!r.ok || !data?.ok) {
            throw new Error(data?.description || `HTTP ${r.status}`)
          }
          return true
        })
      })
    )
    const sent = results.filter((r) => r.status === 'fulfilled').length
    return { ok: sent > 0, sent }
  } catch (err) {
    return { ok: false, sent: 0, error: err?.message || 'Telegram send failed' }
  } finally {
    clearTimeout(timer)
  }
}

export async function sendTelegramAlert({ key, title, details = '', source = 'الموقع', level = 'error' }) {
  const dedupeKey = String(key || `${source}:${title}`).slice(0, 120)
  const now = Date.now()
  const prev = lastAlertSent.get(dedupeKey) || 0
  if (now - prev < ALERT_COOLDOWN_MS) {
    return { ok: false, throttled: true }
  }
  lastAlertSent.set(dedupeKey, now)

  const { alertsThreadId } = getTelegramConfig()
  const { fullStr } = getAlgeriaDateParts()
  const icon = level === 'warn' ? '⚠️' : '🚨'
  const lines = [
    `${icon} <b>${escapeHtml(title)}</b>`,
    `📍 المصدر: ${escapeHtml(source)}`,
    `🕒 الوقت: ${escapeHtml(fullStr)}`,
    details ? `📝 التفاصيل: <code>${escapeHtml(cleanText(details, 300))}</code>` : '',
  ].filter(Boolean)

  return sendTelegramMessage({
    text: lines.join('\n'),
    threadId: alertsThreadId,
  })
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

export async function runHealthChecks(hostHint = '') {
  const siteUrl = String(
    process.env.SITE_URL ||
      (hostHint ? `https://${hostHint}` : '') ||
      'https://dar-el-djellaba-web.vercel.app'
  )
    .trim()
    .replace(/\/+$/, '')

  const sb = getSupabaseServerConfig()
  const andersonToken = String(process.env.ANDERSON_API_TOKEN || '').trim()
  const andersonBase = String(
    process.env.ANDERSON_API_BASE || 'https://anderson-ecommerce.ecotrack.dz'
  )
    .trim()
    .replace(/\/+$/, '')
  const metaToken = String(process.env.META_ACCESS_TOKEN || '').trim()
  const metaAdAccountId = String(process.env.META_AD_ACCOUNT_ID || '')
    .trim()
    .replace(/^act_/, '')

  const checkWebsite = async () => {
    try {
      const { res, ms } = await fetchWithTimeout(siteUrl, { method: 'HEAD' }, 5000)
      const ok = res.ok || res.status === 405
      return { name: 'الموقع', key: 'website', ok, status: res.status, ms, required: true }
    } catch (err) {
      return {
        name: 'الموقع',
        key: 'website',
        ok: false,
        error: err?.name === 'AbortError' ? 'انتهت مهلة الاتصال' : err?.message || 'فشل الاتصال',
        required: true,
      }
    }
  }

  const checkSupabase = async () => {
    if (!sb.url || !sb.readKey) {
      return {
        name: 'Supabase',
        key: 'supabase',
        ok: false,
        skipped: true,
        error: 'غير مضبوط (SUPABASE_URL / KEY)',
        required: false,
      }
    }
    try {
      const { res, ms } = await fetchWithTimeout(
        `${sb.url}/rest/v1/rpc/get_public_catalog`,
        {
          method: 'POST',
          headers: {
            apikey: sb.readKey,
            Authorization: `Bearer ${sb.readKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ p_store_id: sb.storeId, p_include_unpublished: false }),
        },
        5500
      )
      if (!res.ok) {
        return { name: 'Supabase', key: 'supabase', ok: false, status: res.status, ms, required: true }
      }
      const data = await res.json().catch(() => [])
      return {
        name: 'Supabase',
        key: 'supabase',
        ok: true,
        status: res.status,
        ms,
        count: Array.isArray(data) ? data.length : undefined,
        required: true,
      }
    } catch (err) {
      return {
        name: 'Supabase',
        key: 'supabase',
        ok: false,
        error: err?.name === 'AbortError' ? 'انتهت مهلة الاتصال' : err?.message || 'فشل الاتصال',
        required: true,
      }
    }
  }

  const checkAnderson = async () => {
    if (!andersonToken) {
      return {
        name: 'Anderson API',
        key: 'anderson',
        ok: true,
        skipped: true,
        note: 'التوكن غير مضاف في Vercel',
        required: false,
      }
    }
    try {
      const { res, ms } = await fetchWithTimeout(
        `${andersonBase}/api/v1/get/communes?wilaya_id=34`,
        {
          headers: {
            Authorization: `Bearer ${andersonToken}`,
            Accept: 'application/json',
          },
        },
        5500
      )
      return {
        name: 'Anderson API',
        key: 'anderson',
        ok: res.ok,
        status: res.status,
        ms,
        required: true,
      }
    } catch (err) {
      return {
        name: 'Anderson API',
        key: 'anderson',
        ok: false,
        error: err?.name === 'AbortError' ? 'انتهت مهلة الاتصال' : err?.message || 'فشل الاتصال',
        required: true,
      }
    }
  }

  const checkMetaAds = async () => {
    if (!metaToken || !metaAdAccountId) {
      return {
        name: 'Meta Ads',
        key: 'meta_ads',
        ok: true,
        skipped: true,
        note: 'اختياري (أضف META_ACCESS_TOKEN و META_AD_ACCOUNT_ID)',
        required: false,
      }
    }
    try {
      const url = `https://graph.facebook.com/v20.0/act_${encodeURIComponent(
        metaAdAccountId
      )}?fields=account_status,name&access_token=${encodeURIComponent(metaToken)}`
      const { res, ms } = await fetchWithTimeout(url, {}, 5500)
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data?.error) {
        return {
          name: 'Meta Ads',
          key: 'meta_ads',
          ok: false,
          status: res.status,
          ms,
          error: data?.error?.message || `HTTP ${res.status}`,
          required: false,
        }
      }
      // account_status === 1 means ACTIVE in Meta Marketing API
      const active = Number(data?.account_status) === 1
      return {
        name: 'Meta Ads',
        key: 'meta_ads',
        ok: active,
        status: res.status,
        ms,
        note: active ? 'الحساب الإعلاني نشط' : `حالة الحساب: ${data?.account_status} (توقّف أو تقييد!)`,
        required: true,
      }
    } catch (err) {
      return {
        name: 'Meta Ads',
        key: 'meta_ads',
        ok: false,
        error: err?.message || 'فشل فحص Meta Ads',
        required: false,
      }
    }
  }

  const checks = await Promise.all([checkWebsite(), checkSupabase(), checkAnderson(), checkMetaAds()])
  const failedRequired = checks.filter((c) => c.required && !c.ok)
  return {
    ok: failedRequired.length === 0,
    checks,
    failedCount: failedRequired.length,
    checkedAt: getAlgeriaDateParts().fullStr,
  }
}

export function formatHealthReport(report) {
  const header = report.ok
    ? '✅ <b>فحص النظام: كل شيء يعمل بشكل ممتاز</b>'
    : '🚨 <b>تحذير: يوجد عطل في أحد مكونات المتجر!</b>'

  const lines = [header, `🕒 الوقت: ${escapeHtml(report.checkedAt)}`, '']
  for (const c of report.checks) {
    if (c.skipped) {
      lines.push(`⚪ <b>${escapeHtml(c.name)}:</b> ${escapeHtml(c.note || c.error || 'غير مفعّل')}`)
    } else if (c.ok) {
      const extra = c.count !== undefined ? ` (${c.count} موديل)` : c.note ? ` — ${c.note}` : ''
      lines.push(`✅ <b>${escapeHtml(c.name)}:</b> يعمل (${c.ms ?? '-'}ms)${escapeHtml(extra)}`)
    } else {
      const reason = c.error || `HTTP ${c.status}`
      lines.push(`❌ <b>${escapeHtml(c.name)}:</b> عطل (${escapeHtml(reason)})`)
    }
  }
  return lines.join('\n')
}
