// Vercel Serverless Function — فحص صحة الموقع + Supabase + Anderson API (+ Meta Ads اختيارياً)
// أضف ?alert=1 عند استدعائه من UptimeRobot أو cron-job.org كل 5 دقائق لإرسال تنبيه Telegram فوري عند أي عطل.
import { formatHealthReport, runHealthChecks, sendTelegramAlert } from './_lib/telegram.js'

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' })
  }

  const hostHint = String(req.headers?.host || '').split(':')[0]
  const report = await runHealthChecks(hostHint)
  const shouldAlert = req.query?.alert === '1' || req.query?.alert === 'true'

  if (!report.ok && shouldAlert) {
    const failedNames = report.checks
      .filter((c) => c.required && !c.ok)
      .map((c) => c.name)
      .join('، ')
    await sendTelegramAlert({
      key: `health:${failedNames}`,
      title: `توقّف / عطل في: ${failedNames}`,
      source: 'المراقبة التلقائية (/api/health-check)',
      details: report.checks
        .filter((c) => c.required && !c.ok)
        .map((c) => `${c.name}: ${c.error || `HTTP ${c.status}`}${c.note ? ` (${c.note})` : ''}`)
        .join(' | '),
    })
  }

  if (req.method === 'HEAD') {
    return res.status(report.ok ? 200 : 503).end()
  }

  return res.status(report.ok ? 200 : 503).json({
    ...report,
    formatted: req.query?.format === 'text' ? formatHealthReport(report) : undefined,
  })
}
