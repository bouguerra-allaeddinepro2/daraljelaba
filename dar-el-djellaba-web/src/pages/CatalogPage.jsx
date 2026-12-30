import { useEffect, useMemo, useState } from 'react'
import { Search, X, Sparkles } from 'lucide-react'
import { fetchPublicCatalog } from '../lib/supabase'
import { getAllModelSizes, getNormalizedVariants } from '../data/colorVariants'
import ProductCard from '../components/ProductCard'
import TrustStrip from '../components/TrustStrip'
import InstagramIcon from '../components/InstagramIcon'

const INSTAGRAM_URL = 'https://www.instagram.com/je_laba?gwpx=aThpbTY4NDU3b3li'
const SIZE_ORDER = ['S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', 'مقاس موحّد (Standard)', 'Standard', '1', '2', '3', '4']

function getMatchForSize(product, targetSize) {
  const modelSizes = getAllModelSizes(product)
  if (!modelSizes.includes(targetSize)) return null

  const variants = getNormalizedVariants(product)
  if (variants.length > 0) {
    const matched = variants.find(
      (v) => !v.isOutOfStock && (v.sizes || []).includes(targetSize)
    )
    if (!matched) return null
    const params = new URLSearchParams()
    params.set('size', targetSize)
    params.set('color', matched.name)
    return {
      variant: matched,
      qty: matched.stock,
      coverImage: matched.images?.[0] || product.images?.[0] || '',
      secondImage: matched.images?.[1] || '',
      to: `/product/${encodeURIComponent(product.ref)}?${params.toString()}`,
    }
  }

  const qty = Number(product.availableQty) || 0
  if (qty <= 0) return null
  const params = new URLSearchParams()
  params.set('size', targetSize)
  return {
    variant: null,
    qty,
    coverImage: product.images?.[0] || '',
    secondImage: product.images?.[1] || '',
    to: `/product/${encodeURIComponent(product.ref)}?${params.toString()}`,
  }
}

export default function CatalogPage() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [isDemo, setIsDemo] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [query, setQuery] = useState('')
  const [fabricFilter, setFabricFilter] = useState('all')
  const [sizeFilter, setSizeFilter] = useState('all')

  useEffect(() => {
    let active = true
    fetchPublicCatalog()
      .then(({ items, demo }) => {
        if (!active) return
        setProducts(items)
        setIsDemo(demo)
      })
      .catch((err) => {
        if (active) setErrorMsg(err?.message || 'تعذّر تحميل الكتالوج')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const fabrics = useMemo(() => {
    const set = new Set()
    for (const p of products) {
      if (p.fabric && p.fabric.trim()) set.add(p.fabric.trim())
    }
    return ['all', ...Array.from(set)]
  }, [products])

  const fabricMatchedProducts = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products.filter((p) => {
      if (fabricFilter !== 'all' && (p.fabric || '').trim() !== fabricFilter) return false
      if (!q) return true
      const variantNames = getNormalizedVariants(p)
        .map((v) => String(v.name || '').toLowerCase())
        .join(' ')
      return (
        String(p.ref).toLowerCase().includes(q) ||
        String(p.name).toLowerCase().includes(q) ||
        String(p.fabric || '').toLowerCase().includes(q) ||
        variantNames.includes(q)
      )
    })
  }, [products, fabricFilter, query])

  const availableSizes = useMemo(() => {
    const counts = new Map()
    for (const p of fabricMatchedProducts) {
      const modelSizes = getAllModelSizes(p)
      for (const sz of modelSizes) {
        if (getMatchForSize(p, sz)) {
          counts.set(sz, (counts.get(sz) || 0) + 1)
        }
      }
    }
    return Array.from(counts.entries())
      .sort(([a], [b]) => {
        const ia = SIZE_ORDER.indexOf(a)
        const ib = SIZE_ORDER.indexOf(b)
        if (ia !== -1 && ib !== -1) return ia - ib
        if (ia !== -1) return -1
        if (ib !== -1) return 1
        return a.localeCompare(b)
      })
      .map(([size, count]) => ({ size, count }))
  }, [fabricMatchedProducts])

  useEffect(() => {
    if (sizeFilter !== 'all' && !availableSizes.some((s) => s.size === sizeFilter)) {
      setSizeFilter('all')
    }
  }, [sizeFilter, availableSizes])

  const filteredEntries = useMemo(() => {
    if (sizeFilter === 'all') {
      return fabricMatchedProducts.map((product) => ({ product, sizeOverride: null }))
    }
    const list = []
    for (const product of fabricMatchedProducts) {
      const match = getMatchForSize(product, sizeFilter)
      if (match) list.push({ product, sizeOverride: match })
    }
    return list
  }, [fabricMatchedProducts, sizeFilter])

  return (
    <div id="catalog-top" className="max-w-6xl mx-auto px-3.5 sm:px-4 pt-3.5 pb-6 space-y-5">
      {/* Compact editorial heading (products appear immediately above the fold) */}
      <div className="text-center space-y-1">
        <h1 className="text-lg sm:text-xl font-extrabold text-[#162447]">
          تشكيلة دار الجلابة
        </h1>
        <p className="text-xs text-[#5b6475]">
          صور حقيقية 100% • توصيل 58 ولاية • الدفع عند الاستلام مع حق المعاينة
        </p>
      </div>

      {isDemo && (
        <div className="px-4 py-2.5 rounded-2xl bg-[#fef7e0] border border-[#b8860b]/30 text-[#8a6300] text-xs font-bold text-center">
          وضع المعاينة المحلية: أضيفي قيم <span dir="ltr">.env</span> لربط الموقع ببيانات متجرك الحية في Supabase.
        </div>
      )}

      {/* Search, Fabric & Smart Size Filters */}
      <div className="space-y-2.5">
        <div className="relative">
          <label htmlFor="catalog-search" className="sr-only">
            ابحثي بالمرجع أو القماش أو اللون
          </label>
          <Search className="w-4 h-4 text-[#5b6475] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="catalog-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحثي بالمرجع أو القماش أو اللون..."
            className="w-full min-h-[44px] h-11 pr-11 pl-12 rounded-full bg-white border border-[#162447]/20 text-sm font-bold placeholder:font-normal placeholder:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447] focus-visible:ring-offset-1"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="مسح البحث"
              className="absolute left-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-full text-[#5b6475] hover:bg-[#f2efea] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
          {fabrics.map((f) => {
            const active = fabricFilter === f
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFabricFilter(f)}
                className={`shrink-0 min-h-[44px] h-11 px-4 rounded-full text-xs font-extrabold border transition btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447] focus-visible:ring-offset-1 ${
                  active
                    ? 'bg-[#162447] text-white border-[#162447]'
                    : 'bg-white text-[#5b6475] border-[#162447]/20 hover:border-[#162447]/45'
                }`}
              >
                {f === 'all' ? 'الكل' : f}
              </button>
            )
          })}
        </div>

        {/* Smart Dynamic Size Filter */}
        {availableSizes.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1">
            <span className="shrink-0 text-xs font-extrabold text-[#162447]">المقاس:</span>
            <button
              type="button"
              onClick={() => setSizeFilter('all')}
              aria-pressed={sizeFilter === 'all'}
              className={`shrink-0 min-h-[38px] h-9 px-3.5 rounded-full text-xs font-extrabold border transition btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447] ${
                sizeFilter === 'all'
                  ? 'bg-[#162447] text-white border-[#162447]'
                  : 'bg-white text-[#5b6475] border-[#e5e0d8] hover:border-[#162447]/45'
              }`}
            >
              الكل
            </button>
            {availableSizes.map(({ size: sz, count }) => {
              const active = sizeFilter === sz
              const shortLabel = sz.includes('Standard') ? 'Standard' : sz
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSizeFilter(active ? 'all' : sz)}
                  aria-pressed={active}
                  className={`shrink-0 min-h-[38px] h-9 px-3.5 rounded-full text-xs font-extrabold border transition inline-flex items-center gap-1.5 btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447] ${
                    active
                      ? 'bg-[#162447] text-white border-[#162447]'
                      : 'bg-white text-[#111827] border-[#e5e0d8] hover:border-[#162447]/45'
                  }`}
                >
                  <span dir="ltr">{shortLabel}</span>
                  <span
                    className={`text-[11px] font-bold tabular-nums ${
                      active ? 'text-[#f5d78e]' : 'text-[#5b6475]'
                    }`}
                  >
                    ({count})
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Balanced Product Grid (2 cols mobile, 3 cols desktop for clean 3x3) */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="bg-white rounded-2xl border border-[#162447]/8 overflow-hidden animate-pulse">
              <div className="aspect-[3/4] bg-[#e5e0d8]" />
              <div className="p-3 space-y-2">
                <div className="h-3 bg-[#e5e0d8] rounded w-1/2" />
                <div className="h-4 bg-[#e5e0d8] rounded w-4/5" />
                <div className="h-4 bg-[#e5e0d8] rounded w-2/5" />
                <div className="h-11 bg-[#e5e0d8] rounded-full w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : errorMsg ? (
        <div
          role="alert"
          className="card-luxury p-8 text-center text-sm font-bold text-[#be123c]"
        >
          {errorMsg}
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="card-luxury p-8 text-center text-sm text-[#5b6475]">
          لا توجد موديلات مطابقة للبحث حالياً.
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
          {filteredEntries.map(({ product, sizeOverride }, index) => (
            <ProductCard
              key={product.ref}
              product={product}
              sizeOverride={sizeOverride}
              priority={index < 4}
            />
          ))}
        </div>
      )}

      {/* Trust Strip moved BELOW the product grid */}
      <div id="policy-section" className="pt-4 scroll-mt-24">
        <TrustStrip />
      </div>

      {/* Brand Story / Hero moved cleanly BELOW the catalog above the Footer */}
      <section className="rounded-3xl bg-gradient-to-l from-[#162447] to-[#0d162e] text-white p-5 sm:p-7 shadow-sm border border-[#b8860b]/30">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-[#f5d78e] text-xs font-extrabold">
              <Sparkles className="w-4 h-4 text-[#f5d78e]" />
              <span>دار الجلابة — برج بوعريريج 34000</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold leading-snug">
              خبرة أكثر من 30 سنة في الخياطة والتفصيل الجزائري
            </h2>
            <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
              النايلي • الشاوي • الوهراني • كتان مغسول ميشربش. اختاري موديلك واطلبي أونلاين بتوصيل سريع لـ 58 ولاية والدفع عند الاستلام مع حق فتح الطرد والمعاينة.
            </p>
          </div>
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] h-11 px-5 rounded-full bg-white text-[#162447] hover:bg-[#fef7e0] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shrink-0 transition btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d78e]"
          >
            <InstagramIcon className="w-4 h-4" />
            <span>تابعينا على إنستغرام</span>
          </a>
        </div>
      </section>
    </div>
  )
}
