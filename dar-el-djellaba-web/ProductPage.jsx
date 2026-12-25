import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from '../lib/router'
import { ArrowRight, ShoppingBag, MessageCircle, Truck, ShieldCheck } from 'lucide-react'
import { fetchPublicCatalog } from '../lib/supabase'
import { buildWhatsAppUrl, formatDZD, formatPiecesArabic } from '../lib/format'
import { trackViewContent } from '../lib/metaPixel'
import ImageGallery from '../components/ImageGallery'
import OrderForm from '../components/OrderForm'
import TrustStrip from '../components/TrustStrip'
import ProductCard from '../components/ProductCard'

export default function ProductPage() {
  const { ref } = useParams()
  const [catalog, setCatalog] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [liveTotal, setLiveTotal] = useState(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    fetchPublicCatalog()
      .then(({ items }) => {
        if (active) setCatalog(items)
      })
      .catch((err) => {
        if (active) setErrorMsg(err?.message || 'ما قدرناش نحمّلو هاد الموديل دروك')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [ref])

  const product = useMemo(
    () =>
      catalog.find(
        (p) => String(p.ref).toLowerCase() === String(decodeURIComponent(ref || '')).toLowerCase()
      ),
    [catalog, ref]
  )

  const related = useMemo(
    () =>
      catalog
        .filter((p) => p.ref !== product?.ref && Number(p.availableQty) > 0)
        .slice(0, 4),
    [catalog, product]
  )

  useEffect(() => {
    if (product) {
      setLiveTotal(Number(product.salePrice) || 0)
      trackViewContent(product)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [product?.ref])

  const scrollToFirstMissingField = () => {
    const form = document.getElementById('cod-order-form')
    if (!form) return
    const firstEl = document.getElementById('field-first-name')
    const lastEl = document.getElementById('field-last-name')
    const phoneEl = document.getElementById('field-phone')
    const communeBtn = document.getElementById('field-commune')

    let target = form
    if (firstEl && firstEl.value.trim().length < 2) {
      target = firstEl
    } else if (lastEl && lastEl.value.trim().length < 2) {
      target = lastEl
    } else if (phoneEl && phoneEl.value.replace(/[^0-9]/g, '').length < 10) {
      target = phoneEl
    } else if (communeBtn && /اختاري/.test(communeBtn.textContent || '')) {
      target = communeBtn
    }

    target.scrollIntoView({ behavior: 'smooth', block: 'center' })
    if (target.tagName === 'INPUT') {
      setTimeout(() => target.focus(), 350)
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
          <div className="aspect-[4/5] md:aspect-[3/4] rounded-2xl bg-[var(--color-skeleton)]" />
          <div className="space-y-4">
            <div className="h-6 bg-[var(--color-skeleton)] rounded w-1/3" />
            <div className="h-8 bg-[var(--color-skeleton)] rounded w-3/4" />
            <div className="h-44 bg-[var(--color-skeleton)] rounded-2xl" />
          </div>
        </div>
      </div>
    )
  }

  if (errorMsg || !product) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-4">
        <div className="card-luxury p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-[var(--color-brand)]">
            {errorMsg || 'هاد الموديل ما راهش متوفر دروك'}
          </h1>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--color-brand)] text-white text-sm font-bold btn-press"
          >
            <ArrowRight className="w-4 h-4" />
            <span>ارجعي للمتجر</span>
          </Link>
        </div>
      </div>
    )
  }

  const qty = Number(product.availableQty) || 0
  const soldOut = qty <= 0
  const displayTotal = liveTotal ?? (Number(product.salePrice) || 0)
  const restockWhatsAppUrl = buildWhatsAppUrl(
    `السلام عليكم دار الجلابة، قولولي كي يتوفر هاد الموديل:\n${product.name}\nرقم الموديل: #${product.ref}`
  )

  return (
    <div className="max-w-5xl mx-auto px-4 py-5 space-y-8 pb-24 md:pb-10">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[var(--color-brand)] hover:underline"
        >
          <ArrowRight className="w-4 h-4" />
          <span>ارجعي لكامل الموديلات</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {/* Gallery */}
        <ImageGallery
          images={product.images}
          productName={product.name}
          productRef={product.ref}
        />

        {/* Details & COD Form */}
        <div className="space-y-4">
          <div className="card-luxury p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span
                  className="px-2.5 py-1 rounded-lg bg-[var(--color-brand)] text-white text-xs font-bold tabular-nums"
                  dir="ltr"
                >
                  #{product.ref}
                </span>
                {product.fabric && (
                  <span className="px-2.5 py-1 rounded-lg bg-[var(--color-brand-soft)] text-[var(--color-brand)] text-xs font-bold">
                    {product.fabric}
                  </span>
                )}
              </div>
              <span
                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                  soldOut
                    ? 'bg-[var(--color-sand-muted)] text-[var(--color-muted)]'
                    : qty <= 5
                    ? 'bg-[var(--color-gold-soft)] text-[var(--color-accent-dark)]'
                    : 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
                }`}
              >
                {soldOut ? 'خلاص الستوك' : `متوفر (${formatPiecesArabic(qty)})`}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--color-ink)] leading-snug">
              {product.name}
            </h1>

            <div className="flex items-baseline justify-between gap-3 flex-wrap">
              <div className="text-2xl sm:text-3xl font-extrabold text-[var(--color-brand)] tabular-nums" dir="ltr">
                {formatDZD(product.salePrice)}
              </div>
              <span className="text-xs font-bold text-[var(--color-success)] inline-flex items-center gap-1">
                <ShieldCheck className="w-4 h-4" />
                <span>تخلصي كي توصلك</span>
              </span>
            </div>

            {product.description && (
              <p className="text-xs sm:text-sm text-[var(--color-muted)] leading-relaxed pt-2 border-t border-[var(--color-line)]">
                {product.description}
              </p>
            )}

            {/* Quick Anderson Sync Reassurance Strip */}
            <div className="pt-2 border-t border-[var(--color-line)] flex items-center gap-2 text-xs text-[var(--color-ink)] font-semibold">
              <Truck className="w-4 h-4 text-[var(--color-accent-dark)] shrink-0" />
              <span>التوصيل مربوط مباشرة مع Anderson، اختاري stop desk ولا للدار</span>
            </div>
          </div>

          <OrderForm product={product} onTotalChange={setLiveTotal} />
        </div>
      </div>

      <TrustStrip />

      {/* Full Size Guide Table */}
      <section
        id="size-guide-section"
        className="card-luxury overflow-hidden scroll-mt-20"
      >
        <div className="px-4 sm:px-5 py-3.5 bg-[var(--color-brand)] text-white flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-bold">
            دليل المقاسات، باش تخيري taille الصحيحة
          </h2>
          <span className="text-xs font-semibold text-[var(--color-gold-soft)] bg-white/10 px-2.5 py-0.5 rounded-lg">
            دار الجلابة
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-right border-collapse">
            <thead>
              <tr className="bg-[var(--color-surface-warm)] text-[var(--color-brand)] border-b border-[var(--color-line)]">
                <th className="py-3 px-4 font-bold">القياس</th>
                <th className="py-3 px-4 font-bold text-center">بالأرقام</th>
                <th className="py-3 px-4 font-bold text-center">الوزن التقريبي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-line)]">
              {[
                { size: 'S', num: '36 – 38', weight: '45 – 55 كغ' },
                { size: 'M', num: '38 – 40', weight: '55 – 65 كغ' },
                { size: 'L', num: '42 – 44', weight: '65 – 75 كغ' },
                { size: 'XL', num: '44 – 46', weight: '75 – 85 كغ' },
                { size: 'XXL', num: '48 – 50', weight: '85 – 95 كغ' },
                { size: '3XL', num: '52 – 54', weight: '95 – 110 كغ' },
                { size: 'مقاس موحّد (Standard)', num: '38 – 48', weight: '55 – 85 كغ' },
              ].map((row, idx) => (
                <tr
                  key={row.size}
                  className={idx % 2 === 0 ? 'bg-white' : 'bg-[var(--color-row-alt)]'}
                >
                  <td className="py-2.5 px-4 font-bold text-[var(--color-brand)]">
                    <span dir={row.size.includes('مقاس') ? 'rtl' : 'ltr'}>{row.size}</span>
                  </td>
                  <td className="py-2.5 px-4 font-semibold text-[var(--color-ink)] text-center tabular-nums" dir="ltr">
                    {row.num}
                  </td>
                  <td className="py-2.5 px-4 font-bold text-[var(--color-accent-dark)] text-center whitespace-nowrap">
                    {row.weight}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-4 sm:px-5 py-3 bg-[var(--color-surface-warm)] border-t border-[var(--color-line)]">
          <p className="text-xs text-[var(--color-muted)] leading-relaxed">
            هاد المقاسات تقريبية، إذا جيتي بين قياسين ننصحوك تخيري الكبير باش تجيك مريحة.
          </p>
        </div>
      </section>

      {related.length > 0 && (
        <section className="space-y-3.5">
          <h2 className="font-display text-2xl font-bold text-[var(--color-brand)]">
            موديلات أخرى بالاك تعجبك
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4">
            {related.map((item) => (
              <ProductCard key={item.ref} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Smart Mobile Sticky CTA */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[var(--color-line)] px-4 py-3 flex items-center justify-between gap-3 shadow-[var(--shadow-sticky)]">
        {soldOut ? (
          <a
            href={restockWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-11 rounded-xl bg-[var(--color-success)] text-white text-sm font-bold flex items-center justify-center gap-2 btn-press"
          >
            <MessageCircle className="w-4 h-4" />
            <span>قولولي كي تتوفر في واتساب</span>
          </a>
        ) : (
          <>
            <div className="shrink-0">
              <div className="text-[11px] font-semibold text-[var(--color-muted)]">المجموع مع التوصيل</div>
              <div className="text-base font-extrabold text-[var(--color-brand)] tabular-nums" dir="ltr">
                {formatDZD(displayTotal)}
              </div>
            </div>
            <button
              type="button"
              onClick={scrollToFirstMissingField}
              className="flex-1 h-11 rounded-xl bg-[var(--color-brand)] hover:bg-[var(--color-brand-dark)] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm btn-press"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>كمّلي الطلب دروك</span>
            </button>
          </>
        )}
      </div>
    </div>
  )
}
