import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from '../lib/router'
import { ArrowRight, ShoppingBag, MessageCircle, Check } from 'lucide-react'
import { fetchPublicCatalog } from '../lib/supabase'
import { buildWhatsAppUrl, formatDZD, formatPiecesArabic } from '../lib/format'
import { getFirstAvailableColor } from '../data/colorSwatches'
import {
  findVariantByName,
  getFirstAvailableVariant,
  getNormalizedVariants,
} from '../data/colorVariants'
import { trackViewContent } from '../lib/metaPixel'
import ImageGallery from '../components/ImageGallery'
import OrderForm from '../components/OrderForm'
import TrustStrip from '../components/TrustStrip'
import ProductCard from '../components/ProductCard'

export default function ProductPage() {
  const { ref } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [catalog, setCatalog] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [liveTotal, setLiveTotal] = useState(null)
  const [selectedColor, setSelectedColor] = useState('')
  const [isSubmitVisible, setIsSubmitVisible] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    fetchPublicCatalog()
      .then(({ items }) => {
        if (active) setCatalog(items)
      })
      .catch((err) => {
        if (active) setErrorMsg(err?.message || 'تعذّر تحميل المنتج')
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

  const variants = useMemo(() => getNormalizedVariants(product), [product])
  const hasVariants = variants.length > 0

  const { urlColor, urlSize } = useMemo(() => {
    try {
      const sp = new URLSearchParams(location.search || '')
      return { urlColor: sp.get('color') || '', urlSize: sp.get('size') || '' }
    } catch {
      return { urlColor: '', urlSize: '' }
    }
  }, [location.search])

  const activeVariant = useMemo(
    () => (hasVariants ? findVariantByName(variants, selectedColor) || getFirstAvailableVariant(variants) : null),
    [hasVariants, variants, selectedColor]
  )

  const related = useMemo(
    () =>
      catalog
        .filter((p) => p.ref !== product?.ref && Number(p.availableQty) > 0)
        .slice(0, 3),
    [catalog, product]
  )

  useEffect(() => {
    setLiveTotal(null)
  }, [ref])

  useEffect(() => {
    if (!product) return
    if (hasVariants) {
      const fromUrl = urlColor ? findVariantByName(variants, urlColor) : null
      const chosen = fromUrl || getFirstAvailableVariant(variants)
      setSelectedColor(chosen ? chosen.name : '')
    } else {
      setSelectedColor(
        getFirstAvailableColor(product.colors || [], product.out_of_stock_colors || [])
      )
    }
    trackViewContent(product)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.ref])

  useEffect(() => {
    if (!product) return
    const target = document.getElementById('cod-submit-wrap')
    if (!target || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsSubmitVisible(Boolean(entry?.isIntersecting))
      },
      { threshold: 0.15 }
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [product?.ref, selectedColor])

  // Keep selected color in sync when user navigates back/forward between ?color= URLs
  useEffect(() => {
    if (!product || !hasVariants || !urlColor) return
    const fromUrl = findVariantByName(variants, urlColor)
    if (fromUrl && fromUrl.name !== selectedColor) {
      setSelectedColor(fromUrl.name)
    }
  }, [urlColor, product, hasVariants, variants, selectedColor])

  const handleColorChange = (nextColor) => {
    setSelectedColor(nextColor)
    if (product && hasVariants && nextColor) {
      const params = new URLSearchParams()
      params.set('color', nextColor)
      if (urlSize) params.set('size', urlSize)
      const target = `/product/${encodeURIComponent(product.ref)}?${params.toString()}`
      navigate(target, { replace: true })
    }
  }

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
          <div className="aspect-[4/5] md:aspect-[3/4] rounded-2xl bg-[#e5e0d8]" />
          <div className="space-y-4">
            <div className="h-6 bg-[#e5e0d8] rounded w-1/3" />
            <div className="h-8 bg-[#e5e0d8] rounded w-3/4" />
            <div className="h-40 bg-[#e5e0d8] rounded-2xl" />
          </div>
        </div>
      </div>
    )
  }

  if (errorMsg || !product) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-4">
        <div className="card-luxury p-8 space-y-3">
          <h1 className="text-lg font-extrabold text-[#162447]">
            {errorMsg || 'هذا الموديل غير متوفر حالياً'}
          </h1>
          <Link
            to="/"
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#162447] text-white text-sm font-extrabold btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447] focus-visible:ring-offset-1"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة إلى المتجر</span>
          </Link>
        </div>
      </div>
    )
  }

  const qty = activeVariant ? Number(activeVariant.stock) || 0 : Number(product.availableQty) || 0
  const soldOut = qty <= 0
  const displayTotal = liveTotal ?? (Number(product.salePrice) || 0)
  const galleryImages =
    activeVariant && activeVariant.images?.length > 0
      ? activeVariant.images
      : product.images
  const effectiveOutOfStock = activeVariant?.isOutOfStock
    ? [activeVariant.name]
    : product.out_of_stock_colors || []
  const displayTitle = activeVariant
    ? `${product.name} — ${activeVariant.name}`
    : product.name
  const restockWhatsAppUrl = buildWhatsAppUrl(
    `السلام عليكم دار الجلابة، أعلميني من فضلك عندما يتوفر الموديل:\n${displayTitle}\nالرقم المرجعي: #${product.ref}`
  )

  return (
    <div className="max-w-5xl mx-auto px-4 py-4 space-y-8 pb-24 md:pb-8">
      <div>
        <Link
          to="/"
          className="min-h-[44px] inline-flex items-center gap-1.5 px-2 -mr-2 rounded-xl text-xs font-extrabold text-[#162447] hover:bg-[#f2efea] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447] focus-visible:ring-offset-1"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة لجميع الموديلات</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {/* Sticky gallery column on desktop */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <ImageGallery
            key={`${product.ref}-${activeVariant?.name || 'base'}`}
            images={galleryImages}
            productName={displayTitle}
            productRef={product.ref}
            selectedColor={selectedColor}
            colorImages={product.color_images || {}}
            outOfStockColors={effectiveOutOfStock}
          />
        </div>

        {/* Details & COD Form */}
        <div className="space-y-4">
          <div className="card-luxury p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span
                  className="px-2.5 py-1 rounded-lg bg-[#f2efea] text-[#162447] border border-[#e5e0d8] text-xs font-extrabold tabular-nums"
                  dir="ltr"
                >
                  #{product.ref}
                </span>
                {product.fabric && (
                  <span className="px-2.5 py-1 rounded-lg bg-[#f2efea] text-[#162447] border border-[#e5e0d8] text-xs font-bold">
                    {product.fabric}
                  </span>
                )}
              </div>
              <span
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                  soldOut
                    ? 'bg-[#e5e0d8] text-[#5b6475]'
                    : qty <= 5
                    ? 'bg-[#fef3c7] text-[#8a6300]'
                    : 'bg-[#dcfce7] text-[#15803d]'
                }`}
              >
                {soldOut
                  ? activeVariant
                    ? 'نفد هذا اللون'
                    : 'نفذت الكمية'
                  : `متوفر (${formatPiecesArabic(qty)})`}
              </span>
            </div>

            <h1 className="text-xl font-extrabold text-[#111827] leading-snug">{displayTitle}</h1>

            <div className="text-right">
              <span
                className="text-2xl font-extrabold text-[#162447] tabular-nums inline-block"
                dir="ltr"
              >
                {formatDZD(product.salePrice)}
              </span>
            </div>

            {/* Kiabi.dz-style 'ألوان أخرى لنفس الموديل' thumbnail strip directly under the price */}
            {hasVariants && (
              <div className="pt-2.5 border-t border-[#162447]/10 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-[#162447]">
                    ألوان أخرى لنفس الموديل
                  </span>
                  {activeVariant && (
                    <span className="font-bold text-[#5b6475]">
                      {activeVariant.name}
                      {activeVariant.isOutOfStock ? ' — نفد' : ` (${formatPiecesArabic(activeVariant.stock)})`}
                    </span>
                  )}
                </div>
                <div
                  className="flex gap-2.5 overflow-x-auto hide-scrollbar pb-1"
                  role="group"
                  aria-label="ألوان أخرى لنفس الموديل"
                >
                  {variants.map((v) => {
                    const selected = activeVariant?.name === v.name
                    const thumb = v.images?.[0]
                    return (
                      <button
                        key={v.name}
                        type="button"
                        onClick={() => handleColorChange(v.name)}
                        aria-pressed={selected}
                        aria-label={`${v.name}${v.isOutOfStock ? ' (نفد)' : ` (متوفر: ${v.stock})`}`}
                        className={`relative shrink-0 w-[82px] rounded-2xl overflow-hidden border-2 bg-white text-center transition btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447] focus-visible:ring-offset-1 ${
                          selected
                            ? 'border-[#162447] ring-2 ring-[#162447]/25 shadow-sm'
                            : 'border-[#e5e0d8] hover:border-[#162447]/45'
                        } ${v.isOutOfStock ? 'opacity-65' : ''}`}
                      >
                        <div
                          className="relative aspect-[3/4] w-full overflow-hidden flex items-center justify-center"
                          style={{ backgroundColor: thumb ? '#f2efea' : v.hex }}
                        >
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={v.name}
                              loading="lazy"
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <span
                              className="w-8 h-8 rounded-full border-2 border-white/60 shadow-inner"
                              style={{ backgroundColor: v.hex }}
                              aria-hidden="true"
                            />
                          )}
                          {selected && !v.isOutOfStock && (
                            <span
                              aria-hidden="true"
                              className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#162447] text-white flex items-center justify-center shadow"
                            >
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                          )}
                          {v.isOutOfStock && (
                            <span className="absolute inset-x-0 bottom-0 py-0.5 bg-[#111827]/85 text-white text-xs font-extrabold">
                              نفد
                            </span>
                          )}
                        </div>
                        <div className="px-1 py-1.5 flex items-center justify-center gap-1">
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                              v.isLight ? 'border border-[#111827]/30' : 'border border-black/15'
                            }`}
                            style={{ backgroundColor: v.hex }}
                            aria-hidden="true"
                          />
                          <span
                            className={`text-xs font-extrabold leading-tight truncate ${
                              v.isOutOfStock ? 'line-through text-[#5b6475]' : 'text-[#111827]'
                            }`}
                          >
                            {v.name}
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {product.description && (
              <p className="text-sm text-[#5b6475] leading-relaxed pt-2 border-t border-[#162447]/10">
                {product.description}
              </p>
            )}
          </div>

          <OrderForm
            key={product.ref}
            product={product}
            variants={variants}
            onTotalChange={setLiveTotal}
            selectedColor={selectedColor}
            onColorChange={handleColorChange}
            initialSize={urlSize}
          />
        </div>
      </div>

      <div id="policy-section" className="scroll-mt-24">
        <TrustStrip />
      </div>

      {/* Full Size Guide Table */}
      <section
        id="size-guide-section"
        className="card-luxury overflow-hidden border-[#b8860b]/25 scroll-mt-24"
      >
        <div className="px-4 py-3.5 bg-[#162447] text-white flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-extrabold">
            دليل المقاسات — بالأحرف والأرقام والوزن
          </h2>
          <span className="text-xs font-bold text-[#f5d78e] bg-white/10 px-2.5 py-0.5 rounded-lg">
            دار الجلابة
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-right border-collapse">
            <thead>
              <tr className="bg-[#faf8f5] text-[#162447] border-b border-[#162447]/15">
                <th className="py-2.5 px-3 sm:px-4 font-extrabold">المقاس</th>
                <th className="py-2.5 px-3 sm:px-4 font-extrabold text-center">المقاس بالأرقام</th>
                <th className="py-2.5 px-3 sm:px-4 font-extrabold text-center">الوزن التقريبي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#162447]/10">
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
                  className={idx % 2 === 0 ? 'bg-white' : 'bg-[#fdfbfc]'}
                >
                  <td className="py-2.5 px-3 sm:px-4 font-extrabold text-[#162447]">
                    <span dir={row.size.includes('مقاس') ? 'rtl' : 'ltr'}>{row.size}</span>
                  </td>
                  <td className="py-2.5 px-3 sm:px-4 font-bold text-[#111827] text-center tabular-nums" dir="ltr">
                    {row.num}
                  </td>
                  <td className="py-2.5 px-3 sm:px-4 font-bold text-[#8a6300] text-center whitespace-nowrap">
                    {row.weight}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-2.5 bg-[#faf8f5] border-t border-[#162447]/10">
          <p className="text-xs text-[#5b6475] leading-relaxed">
            المقاسات تقريبية — إذا كنتِ بين مقاسين ننصح باختيار المقاس الأكبر للراحة.
          </p>
        </div>
      </section>

      {related.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-extrabold text-[#162447]">موديلات أخرى قد تعجبك</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
            {related.map((item) => (
              <ProductCard key={item.ref} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Smart Mobile Sticky CTA (hides automatically when main submit button is in view) */}
      {!isSubmitVisible && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-[#162447]/15 px-4 py-3 flex items-center justify-between gap-3 shadow-[0_-4px_18px_rgba(22,36,71,0.1)]">
          {soldOut ? (
            <a
              href={restockWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] h-11 rounded-full bg-[#15803d] hover:bg-[#166534] text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447] focus-visible:ring-offset-1"
            >
              <MessageCircle className="w-4 h-4" />
              <span>أعلميني عند التوفر عبر واتساب</span>
            </a>
          ) : (
            <>
              <div className="shrink-0">
                <div className="text-xs font-bold text-[#5b6475]">المجموع مع التوصيل</div>
                <div className="text-base font-extrabold text-[#162447] tabular-nums" dir="ltr">
                  {formatDZD(displayTotal)}
                </div>
              </div>
              <button
                type="button"
                onClick={scrollToFirstMissingField}
                className="flex-1 min-h-[44px] h-11 rounded-full bg-[#162447] hover:bg-[#0f1a36] text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447] focus-visible:ring-offset-1"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>اطلبي الآن</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
