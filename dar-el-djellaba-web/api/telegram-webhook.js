// Vercel Serverless Function — Telegram Admin Bot Webhook لدار الجلابة (مستقل ذاتياً 100% بدون استيراد _lib)
// يدعم الأوامر المحمية بقائمة TELEGRAM_CHAT_ID البيضاء فقط:
//   /health         ← فحص سريع للموقع + Supabase + Anderson (+ Meta Ads)
//   /today          ← الدخل اليوم، عدد الطلبيات، ونسبة التأكيد
//   /stock 0006     ← عرض الكمية والألوان والمقاسات المتبقية لموديل
//   /hide 0006      ← إخفاء موديل من الموقع الحي فوراً
//   /show 0006      ← إعادة إظهار موديل مخفي في الموقع الحي
//   /help           ← عرض قائمة الأوامر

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

function formatDA(value) {
  const n = Math.round(Number(value) || 0)
  return `${n.toLocaleString('en-US')} DA`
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

function getTelegramConfig() {
  const botToken = String(process.env.TELEGRAM_BOT_TOKEN || '').trim()
  const chatIds = String(process.env.TELEGRAM_CHAT_ID || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
  return { botToken, chatIds }
}

function getSupabaseServerConfig() {
  const url = String(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '')
  const serviceKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()
  const anonKey = String(process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim()
  const storeId = String(process.env.STORE_ID || process.env.VITE_STORE_ID || 'dar-djellaba-bba').trim()
  return { url, serviceKey, anonKey, readKey: serviceKey || anonKey, storeId }
}

async function sendTelegramMessage({ text, chatId, threadId }) {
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

async function runHealthChecks(hostHint = '') {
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
      return { name: 'الموقع', ok: res.ok || res.status === 405, status: res.status, ms, required: true }
    } catch (err) {
      return {
        name: 'الموقع',
        ok: false,
        error: err?.name === 'AbortError' ? 'انتهت مهلة الاتصال' : err?.message || 'فشل الاتصال',
        required: true,
      }
    }
  }

  const checkSupabase = async () => {
    if (!sb.url || !sb.readKey) {
      return { name: 'Supabase', ok: false, skipped: true, error: 'غير مضبوط (SUPABASE_URL / KEY)', required: false }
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
      if (!res.ok) return { name: 'Supabase', ok: false, status: res.status, ms, required: true }
      const data = await res.json().catch(() => [])
      return {
        name: 'Supabase',
        ok: true,
        status: res.status,
        ms,
        count: Array.isArray(data) ? data.length : undefined,
        required: true,
      }
    } catch (err) {
      return {
        name: 'Supabase',
        ok: false,
        error: err?.name === 'AbortError' ? 'انتهت مهلة الاتصال' : err?.message || 'فشل الاتصال',
        required: true,
      }
    }
  }

  const checkAnderson = async () => {
    if (!andersonToken) {
      return { name: 'Anderson API', ok: true, skipped: true, note: 'التوكن غير مضاف في Vercel', required: false }
    }
    try {
      const { res, ms } = await fetchWithTimeout(
        `${andersonBase}/api/v1/get/communes?wilaya_id=34`,
        { headers: { Authorization: `Bearer ${andersonToken}`, Accept: 'application/json' } },
        5500
      )
      return { name: 'Anderson API', ok: res.ok, status: res.status, ms, required: true }
    } catch (err) {
      return {
        name: 'Anderson API',
        ok: false,
        error: err?.name === 'AbortError' ? 'انتهت مهلة الاتصال' : err?.message || 'فشل الاتصال',
        required: true,
      }
    }
  }

  const checkMetaAds = async () => {
    if (!metaToken || !metaAdAccountId) {
      return { name: 'Meta Ads', ok: true, skipped: true, note: 'اختياري (غير مهيأ)', required: false }
    }
    try {
      const url = `https://graph.facebook.com/v20.0/act_${encodeURIComponent(
        metaAdAccountId
      )}?fields=account_status,name&access_token=${encodeURIComponent(metaToken)}`
      const { res, ms } = await fetchWithTimeout(url, {}, 5500)
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data?.error) {
        return { name: 'Meta Ads', ok: false, status: res.status, ms, error: data?.error?.message || `HTTP ${res.status}`, required: false }
      }
      const active = Number(data?.account_status) === 1
      return {
        name: 'Meta Ads',
        ok: active,
        status: res.status,
        ms,
        note: active ? 'الحساب الإعلاني نشط' : `حالة الحساب: ${data?.account_status} (توقّف أو تقييد!)`,
        required: true,
      }
    } catch (err) {
      return { name: 'Meta Ads', ok: false, error: err?.message || 'فشل فحص Meta Ads', required: false }
    }
  }

  const checks = await Promise.all([checkWebsite(), checkSupabase(), checkAnderson(), checkMetaAds()])
  const failedRequired = checks.filter((c) => c.required && !c.ok)
  return { ok: failedRequired.length === 0, checks, checkedAt: getAlgeriaDateParts().fullStr }
}

function formatHealthReport(report) {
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

const HELP_TEXT = [
  '🤖 <b>مساعد دار الجلابة — الأوامر المتاحة</b>',
  '',
  '• <code>/health</code> — فحص الموقع + Supabase + Anderson (+ الإعلانات)',
  '• <code>/today</code> — دخل اليوم، الطلبيات، ونسبة التأكيد',
  '• <code>/stock 0006</code> — الألوان والمقاسات والكمية المتبقية للموديل',
  '• <code>/hide 0006</code> — إخفاء موديل خالص من الموقع في ثانية',
  '• <code>/show 0006</code> — إعادة نشر موديل مخفي في الموقع',
  '• <code>/help</code> — عرض هذه القائمة',
].join('\n')

function normalizeRef(raw) {
  return String(raw || '')
    .trim()
    .replace(/^#/, '')
    .replace(/\s+/g, '')
    .slice(0, 40)
}

async function fetchCatalogItem(ref, sb) {
  const res = await fetch(`${sb.url}/rest/v1/rpc/get_public_catalog`, {
    method: 'POST',
    headers: {
      apikey: sb.readKey,
      Authorization: `Bearer ${sb.readKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ p_store_id: sb.storeId, p_include_unpublished: true }),
  })
  if (!res.ok) throw new Error(`Supabase HTTP ${res.status}`)
  const items = await res.json()
  if (!Array.isArray(items)) return null
  const target = normalizeRef(ref).toLowerCase()
  return (
    items.find((m) => normalizeRef(m?.ref).toLowerCase() === target) ||
    items.find((m) => normalizeRef(m?.ref).toLowerCase().replace(/^0+/, '') === target.replace(/^0+/, '')) ||
    null
  )
}

async function handleStockCommand(ref) {
  if (!ref) return '⚠️ اكتب رقم الموديل بعد الأمر، مثال: <code>/stock 0006</code>'
  const sb = getSupabaseServerConfig()
  if (!sb.url || !sb.readKey) {
    return '⚠️ متغيرات Supabase غير مضبوطة على Vercel (<code>SUPABASE_URL</code> / <code>SUPABASE_SERVICE_ROLE_KEY</code>).'
  }
  const item = await fetchCatalogItem(ref, sb)
  if (!item) return `❌ لم أجد موديلاً بالرقم <code>#${escapeHtml(ref)}</code>.`

  const status = item.is_published === false ? 'مخفي عن الموقع 🙈' : 'منشور في الموقع ✅'
  const lines = [
    `👗 <b>#${escapeHtml(item.ref)} — ${escapeHtml(item.name || 'موديل')}</b>`,
    `📌 الحالة: ${status}`,
    `💰 السعر: <b>${escapeHtml(formatDA(item.sale_price ?? item.salePrice ?? 0))}</b>`,
    `📦 المخزون الكلي: <b>${escapeHtml(item.available_qty ?? item.availableQty ?? 0)} قطعة</b>`,
  ]

  const variants = Array.isArray(item.color_variants) ? item.color_variants : []
  if (variants.length) {
    lines.push('', '🎨 <b>الألوان والمقاسات:</b>')
    for (const v of variants) {
      const stockNum = Number(v?.stock)
      const stockBadge = Number.isFinite(stockNum)
        ? stockNum <= 0
          ? '❌ خالص'
          : `(${stockNum} قطعة)`
        : ''
      const sizes = Array.isArray(v?.sizes) && v.sizes.length ? v.sizes.join('، ') : '—'
      lines.push(`• <b>${escapeHtml(v?.name || 'لون')}</b> ${stockBadge} — [${escapeHtml(sizes)}]`)
    }
  } else {
    const colors = Array.isArray(item.colors) ? item.colors : []
    const sizes = Array.isArray(item.sizes) ? item.sizes : []
    const oos = Array.isArray(item.out_of_stock_colors) ? item.out_of_stock_colors : []
    if (colors.length) {
      lines.push(
        `🎨 الألوان: ${colors
          .map((c) => {
            const name = String(c).split('|')[0]
            return oos.includes(c) || oos.includes(name) ? `<s>${escapeHtml(name)}</s> (خالص)` : escapeHtml(name)
          })
          .join('، ')}`
      )
    }
    if (sizes.length) lines.push(`📏 المقاسات: ${escapeHtml(sizes.join('، '))}`)
  }
  return lines.join('\n')
}

async function handleTogglePublish(ref, publish) {
  const cmdName = publish ? '/show' : '/hide'
  if (!ref) return `⚠️ اكتب رقم الموديل بعد الأمر، مثال: <code>${cmdName} 0006</code>`
  const sb = getSupabaseServerConfig()
  if (!sb.url || !sb.serviceKey) {
    return '⚠️ لتفعيل أمر <code>/hide</code> و <code>/show</code> أضف <code>SUPABASE_SERVICE_ROLE_KEY</code> في Vercel Environment Variables.'
  }

  const item = await fetchCatalogItem(ref, sb)
  const targetRef = item?.ref || ref

  const patchRes = await fetch(
    `${sb.url}/rest/v1/web_product_media?model_ref=eq.${encodeURIComponent(targetRef)}`,
    {
      method: 'PATCH',
      headers: {
        apikey: sb.serviceKey,
        Authorization: `Bearer ${sb.serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify({
        is_published: publish,
        updated_at: new Date().toISOString(),
      }),
    }
  )
  if (!patchRes.ok) {
    return `❌ تعذّر تحديث الموديل <code>#${escapeHtml(targetRef)}</code> (HTTP ${patchRes.status}).`
  }
  const rows = await patchRes.json().catch(() => [])
  if (!Array.isArray(rows) || !rows.length) {
    const upsertRes = await fetch(`${sb.url}/rest/v1/web_product_media`, {
      method: 'POST',
      headers: {
        apikey: sb.serviceKey,
        Authorization: `Bearer ${sb.serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        model_ref: targetRef,
        is_published: publish,
        updated_at: new Date().toISOString(),
      }),
    })
    if (!upsertRes.ok) {
      return `❌ لم أجد سجل الموديل <code>#${escapeHtml(targetRef)}</code> لتحديثه.`
    }
  }

  return publish
    ? `✅ تم <b>إظهار</b> الموديل <code>#${escapeHtml(targetRef)}</code>${item?.name ? ` (${escapeHtml(item.name)})` : ''} في الموقع الحي.`
    : `🙈 تم <b>إخفاء</b> الموديل <code>#${escapeHtml(targetRef)}</code>${item?.name ? ` (${escapeHtml(item.name)})` : ''} من الموقع الحي فوراً.`
}

async function handleTodayCommand() {
  const sb = getSupabaseServerConfig()
  if (!sb.url || !sb.serviceKey) {
    return '⚠️ لتفعيل أمر <code>/today</code> أضف <code>SUPABASE_SERVICE_ROLE_KEY</code> في Vercel Environment Variables.'
  }

  const { dateStr, fullStr } = getAlgeriaDateParts()
  const snapRes = await fetch(
    `${sb.url}/rest/v1/store_snapshots?store_id=eq.${encodeURIComponent(sb.storeId)}&select=data,updated_at&limit=1`,
    {
      headers: {
        apikey: sb.serviceKey,
        Authorization: `Bearer ${sb.serviceKey}`,
        Accept: 'application/json',
      },
    }
  )
  if (!snapRes.ok) {
    return `❌ تعذّر قراءة بيانات اليوم من Supabase (HTTP ${snapRes.status}).`
  }

  const rows = await snapRes.json().catch(() => [])
  const snapData = rows?.[0]?.data || {}
  const sales = Array.isArray(snapData.sales) ? snapData.sales : []
  const orders = Array.isArray(snapData.orders) ? snapData.orders : []
  const expenses = Array.isArray(snapData.expenses) ? snapData.expenses : []

  const isToday = (val) => String(val || '').startsWith(dateStr)

  const todaySales = sales.filter((s) => isToday(s?.date || s?.createdAt || s?.timestamp))
  const todayExpenses = expenses.filter((e) => isToday(e?.date || e?.createdAt || e?.timestamp))
  const todayOrders = orders.filter((o) => isToday(o?.createdAt || o?.date || o?.orderDate))

  const grossSales = todaySales.reduce(
    (sum, s) => sum + (Number(s?.total ?? s?.amount ?? s?.salePrice ?? s?.price) || 0),
    0
  )
  const totalExpenses = todayExpenses.reduce((sum, e) => sum + (Number(e?.amount) || 0), 0)
  const netCash = grossSales - totalExpenses

  const counts = { new: 0, confirmed: 0, shipped: 0, delivered: 0, returned: 0 }
  for (const o of todayOrders) {
    const st = String(o?.status || 'new').toLowerCase()
    if (st in counts) counts[st] += 1
    else if (st === 'pending') counts.new += 1
  }
  const totalOrd = todayOrders.length
  const confirmedPlus = counts.confirmed + counts.shipped + counts.delivered
  const confirmRate = totalOrd > 0 ? Math.round((confirmedPlus / totalOrd) * 100) : 0

  return [
    `📊 <b>ملخص اليوم — دار الجلابة</b>`,
    `🕒 ${escapeHtml(fullStr)}`,
    '',
    `💵 مبيعات المحل: <b>${escapeHtml(formatDA(grossSales))}</b> (${todaySales.length} عملية)`,
    `📤 المصاريف والروثور: ${escapeHtml(formatDA(totalExpenses))}`,
    `💰 <b>الصافي المتوقع: ${escapeHtml(formatDA(netCash))}</b>`,
    '',
    `📦 <b>طلبيات الأونلاين اليوم: ${totalOrd}</b>`,
    `• جديدة للتأكيد: ${counts.new}`,
    `• مؤكدة: ${counts.confirmed} | قيد التوصيل: ${counts.shipped}`,
    `• مستلمة: ${counts.delivered} | روتور: ${counts.returned}`,
    `🎯 نسبة التأكيد: <b>${confirmRate}%</b>`,
  ].join('\n')
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8')

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' })
  }

  const expectedSecret = String(process.env.TELEGRAM_WEBHOOK_SECRET || '').trim()
  if (expectedSecret) {
    const gotSecret = String(req.headers?.['x-telegram-bot-api-secret-token'] || '').trim()
    if (gotSecret !== expectedSecret) {
      return res.status(403).json({ ok: false, error: 'Invalid secret token' })
    }
  }

  const update =
    req.body && typeof req.body === 'object'
      ? req.body
      : (() => {
          try {
            return JSON.parse(String(req.body || '{}'))
          } catch {
            return {}
          }
        })()

  const message = update?.message || update?.edited_message
  const chatId = message?.chat?.id
  const threadId = message?.message_thread_id
  const rawText = cleanText(message?.text || '', 200)

  if (!chatId || !rawText.startsWith('/')) {
    return res.status(200).json({ ok: true, ignored: true })
  }

  const { chatIds } = getTelegramConfig()
  if (!chatIds.includes(String(chatId))) {
    return res.status(200).json({ ok: true, unauthorized: true })
  }

  const [rawCmd, ...args] = rawText.split(/\s+/)
  const cmd = rawCmd.toLowerCase().split('@')[0]
  const argRef = normalizeRef(args[0])
  const hostHint = String(req.headers?.host || '').split(':')[0]

  let reply = HELP_TEXT
  try {
    if (cmd === '/start' || cmd === '/help') {
      reply = HELP_TEXT
    } else if (cmd === '/health') {
      const report = await runHealthChecks(hostHint)
      reply = formatHealthReport(report)
    } else if (cmd === '/stock') {
      reply = await handleStockCommand(argRef)
    } else if (cmd === '/hide') {
      reply = await handleTogglePublish(argRef, false)
    } else if (cmd === '/show') {
      reply = await handleTogglePublish(argRef, true)
    } else if (cmd === '/today') {
      reply = await handleTodayCommand()
    } else {
      reply = `❓ أمر غير معروف: <code>${escapeHtml(cmd)}</code>\n\n${HELP_TEXT}`
    }
  } catch (err) {
    reply = `❌ حدث خطأ أثناء تنفيذ الأمر: <code>${escapeHtml(err?.message || 'غير معروف')}</code>`
  }

  await sendTelegramMessage({ text: reply, chatId, threadId })
  return res.status(200).json({ ok: true })
}
