// Vercel Serverless Function — وسيط آمن لجلب كل بلديات أندرسن / EcoTrack
// يقرأ المفتاح من Vercel Environment Variables فقط (ANDERSON_API_TOKEN) ولا يكشفه للمتصفح أبداً.

import { sendTelegramAlert } from './_lib/telegram.js'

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
      await sendTelegramAlert({
        key: `anderson-http-${upstream.status}`,
        title: 'عطل في API التوصيل (Anderson)',
        source: '/api/communes',
        details: `Anderson API returned HTTP ${upstream.status} (wilaya_id=${wid})`,
      }).catch(() => {})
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

    // Cache at Vercel Edge CDN for 24h (fast on 4G, fewer calls to Anderson)
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800')
    return res.status(200).json({ ok: true, wilaya_id: wid, count: communes.length, communes })
  } catch (err) {
    await sendTelegramAlert({
      key: 'anderson-unreachable',
      title: 'تعذّر الوصول إلى API التوصيل (Anderson)',
      source: '/api/communes',
      details: err?.message || `wilaya_id=${wid}`,
    }).catch(() => {})
    return res.status(502).json({ ok: false, error: 'Failed to reach Anderson API' })
  }
}
