const PIXEL_ID = String(import.meta.env.VITE_META_PIXEL_ID || '').trim()

let initialized = false
const firedCheckouts = new Set()
const firedPurchases = new Set()

export function initMetaPixel() {
  if (!PIXEL_ID || initialized || typeof window === 'undefined') return
  initialized = true

  if (!window.fbq) {
    const n = function (...args) {
      n.callMethod ? n.callMethod(...args) : n.queue.push(args)
    }
    window.fbq = n
    window._fbq = n
    n.push = n
    n.loaded = true
    n.version = '2.0'
    n.queue = []
    const t = document.createElement('script')
    t.async = true
    t.src = 'https://connect.facebook.net/en_US/fbevents.js'
    const s = document.getElementsByTagName('script')[0]
    s?.parentNode?.insertBefore(t, s)
  }

  window.fbq('init', PIXEL_ID)
}

export function trackPageView() {
  if (!PIXEL_ID || typeof window === 'undefined') return
  initMetaPixel()
  window.fbq?.('track', 'PageView')
}

export function trackViewContent(product) {
  if (!PIXEL_ID || !product || typeof window === 'undefined') return
  initMetaPixel()
  window.fbq?.('track', 'ViewContent', {
    content_ids: [product.ref],
    content_name: product.name,
    content_type: 'product',
    value: Number(product.salePrice) || 0,
    currency: 'DZD',
  })
}

export function trackInitiateCheckout(product) {
  if (!PIXEL_ID || !product || typeof window === 'undefined') return
  if (firedCheckouts.has(product.ref)) return
  firedCheckouts.add(product.ref)
  initMetaPixel()
  window.fbq?.('track', 'InitiateCheckout', {
    content_ids: [product.ref],
    content_name: product.name,
    value: Number(product.salePrice) || 0,
    currency: 'DZD',
    num_items: 1,
  })
}

export function trackPurchase({ orderId, modelRef, modelName, value }) {
  if (!PIXEL_ID || !orderId || typeof window === 'undefined') return
  if (firedPurchases.has(orderId)) return
  firedPurchases.add(orderId)
  initMetaPixel()
  window.fbq?.(
    'track',
    'Purchase',
    {
      content_ids: [modelRef],
      content_name: modelName,
      content_type: 'product',
      value: Number(value) || 0,
      currency: 'DZD',
      num_items: 1,
    },
    { eventID: orderId }
  )
}
