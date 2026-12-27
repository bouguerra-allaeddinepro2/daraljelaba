// Vercel Serverless Function — إشعار Telegram فوري عند وصول طلبية جديدة من الموقع
// يقرأ TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID من متغيرات البيئة في Vercel فقط (بدون VITE_).
// لا يكشف التوكن للمتصفح أبداً، ويدعم أكثر من Chat ID مفصولة بفاصلة.

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .trim()
}

function cleanText(value, maxLen = 140) {
  return String(value ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, maxLen)
}

function toWaPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '')
  if (digits.startsWith('213') && digits.length >= 11) return digits
  if (digits.startsWith('0') && digits.length === 10) return `213${digits.slice(1)}`
  return ''
}

function formatDA(value) {
  const n = Math.round(Number(value) || 0)
  return `${n.toLocaleString('en-US')} DA`
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8')

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' })
  }

  const botToken = String(process.env.TELEGRAM_BOT_TOKEN || '').trim()
  const rawChatIds = String(process.env.TELEGRAM_CHAT_ID || '').trim()
  const chatIds = rawChatIds
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)

  if (!botToken || !chatIds.length) {
    return res.status(200).json({
      ok: false,
      skipped: true,
      error: 'Telegram env vars are not configured on Vercel',
    })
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

  const orderId = cleanText(body.orderId, 60)
  const customerName = cleanText(body.customerName, 100)
  const phone = cleanText(body.phone, 24)
  const wilayaCode = cleanText(body.wilayaCode, 4)
  const wilayaName = cleanText(body.wilayaName, 60)
  const commune = cleanText(body.commune, 80)
  const address = cleanText(body.address, 160)
  const modelRef = cleanText(body.modelRef, 40)
  const modelName = cleanText(body.modelName, 100)
  const color = cleanText(body.color, 50)
  const size = cleanText(body.size, 40)
  const deliveryType = body.deliveryType === 'stopdesk' ? 'stopdesk' : 'home'
  const deliveryLabel = deliveryType === 'stopdesk' ? 'مكتب التوصيل (Stop Desk)' : 'توصيل للمنزل'
  const salePrice = Number(body.salePrice) || 0
  const deliveryFee = Number(body.deliveryFee) || 0
  const totalCod = Number(body.totalCod) || salePrice + deliveryFee

  if (!customerName || !phone || !modelRef) {
    return res.status(400).json({ ok: false, error: 'Missing required order fields' })
  }

  const now = new Date()
  const timeStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Algiers',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(now)

  const lines = [
    '🛍️ <b>طلبية جديدة — دار الجلابة</b>',
    orderId ? `🆔 الطلبية: <code>${escapeHtml(orderId)}</code>` : '',
    `🕒 الوقت: ${escapeHtml(timeStr)}`,
    '',
    `👤 الزبونة: <b>${escapeHtml(customerName)}</b>`,
    `📞 الهاتف: <code>${escapeHtml(phone)}</code>`,
    '',
    `👗 الموديل: <b>#${escapeHtml(modelRef)}</b> — ${escapeHtml(modelName)}`,
    color ? `🎨 اللون: <b>${escapeHtml(color)}</b>` : '',
    size ? `📏 المقاس: <b>${escapeHtml(size)}</b>` : '',
    '',
    `📍 الولاية: <b>${escapeHtml(wilayaCode ? `${wilayaCode} — ${wilayaName}` : wilayaName)}</b>`,
    commune ? `🏘️ البلدية: ${escapeHtml(commune)}` : '',
    deliveryType === 'home' && address && address !== commune
      ? `🏠 العنوان: ${escapeHtml(address)}`
      : '',
    `🚚 نوع التوصيل: ${escapeHtml(deliveryLabel)}`,
    '',
    `🏷️ سعر الموديل: ${escapeHtml(formatDA(salePrice))}`,
    `📦 التوصيل: ${escapeHtml(formatDA(deliveryFee))}`,
    `💰 <b>المجموع عند الاستلام: ${escapeHtml(formatDA(totalCod))}</b>`,
  ].filter((line, idx, arr) => {
    if (line !== '') return true
    return idx > 0 && arr[idx - 1] !== ''
  })

  const messageText = lines.join('\n')
  const waPhone = toWaPhone(phone)
  const waConfirmMsg = `السلام عليكم ${customerName}، بخصوص طلبيتك من دار الجلابة (${modelName} #${modelRef}${color ? ` - ${color}` : ''}${size ? ` - مقاس ${size}` : ''})، المجموع ${formatDA(totalCod)}. هل نؤكد إرسالها؟`
  const replyMarkup = waPhone
    ? {
        inline_keyboard: [
          [
            {
              text: '💬 تأكيد عبر واتساب',
              url: `https://wa.me/${waPhone}?text=${encodeURIComponent(waConfirmMsg)}`,
            },
          ],
        ],
      }
    : undefined

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 6000)

  try {
    const results = await Promise.allSettled(
      chatIds.map((chatId) =>
        fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            chat_id: chatId,
            text: messageText,
            parse_mode: 'HTML',
            disable_web_page_preview: true,
            ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
          }),
        }).then(async (r) => {
          const data = await r.json().catch(() => ({}))
          if (!r.ok || !data?.ok) {
            throw new Error(data?.description || `HTTP ${r.status}`)
          }
          return true
        })
      )
    )

    const sentCount = results.filter((r) => r.status === 'fulfilled').length
    if (sentCount === 0) {
      return res.status(502).json({ ok: false, error: 'Failed to send Telegram notification' })
    }
    return res.status(200).json({ ok: true, sent: sentCount })
  } catch {
    return res.status(502).json({ ok: false, error: 'Telegram request timed out or failed' })
  } finally {
    clearTimeout(timer)
  }
}
