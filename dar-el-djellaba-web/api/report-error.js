// Vercel Serverless Function — استقبال تنبيهات أخطاء الموقع (مثل فشل إرسال طلبية) وإرسالها إلى Telegram
import { cleanText, sendTelegramAlert } from './_lib/telegram.js'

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
