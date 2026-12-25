import { useEffect, useMemo, useState } from 'react'
import { Search, X, Sparkles } from 'lucide-react'
import { fetchPublicCatalog } from '../lib/supabase'
import ProductCard from '../components/ProductCard'
import TrustStrip from '../components/TrustStrip'
import InstagramIcon from '../components/InstagramIcon'

const INSTAGRAM_URL = 'https://www.instagram.com/je_laba?gwpx=aThpbTY4NDU3b3li'

export default function CatalogPage() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [isDemo, setIsDemo] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [query, setQuery] = useState('')
  const [fabricFilter, setFabricFilter] = useState('all')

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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products.filter((p) => {
      if (fabricFilter !== 'all' && (p.fabric || '').trim() !== fabricFilter) return false
      if (!q) return true
      return (
        String(p.ref).toLowerCase().includes(q) ||
        String(p.name).toLowerCase().includes(q) ||
        String(p.fabric || '').toLowerCase().includes(q)
      )
    })
  }, [products, fabricFilter, query])

  return (
    <div className="max-w-6xl mx-auto px-3.5 sm:px-4 pt-3.5 pb-6 space-y-5">
      {/* Compact editorial heading (products appear immediately above the fold) */}
      <div className="text-center space-y-1">
        <h1 className="text-lg sm:text-xl font-extrabold text-[#6b1d45]">
          تشكيلة دار الجلابة
        </h1>
        <p className="text-[11px] sm:text-xs text-[#6c5a65]">
          صور حقيقية 100% • توصيل 58 ولاية • الدفع عند الاستلام مع حق المعاينة
        </p>
      </div>

      {isDemo && (
        <div className="px-4 py-2 rounded-2xl bg-[#fef7e0] border border-[#b8860b]/30 text-[#926800] text-xs font-bold text-center">
          وضع المعاينة المحلية: أضيفي قيم <span dir="ltr">.env</span> لربط الموقع ببيانات متجرك الحية في Supabase.
        </div>
      )}

      {/* Search & Fabric Filters */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[#6c5a65] absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحثي بالمرجع أو القماش..."
            className="w-full h-10 pr-10 pl-9 rounded-full bg-white border border-[#6b1d45]/15 text-sm font-bold placeholder:font-normal placeholder:text-xs focus:outline-none focus:border-[#6b1d45]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="مسح البحث"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#f8f5f7] text-[#6c5a65] flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-0.5">
          {fabrics.map((f) => {
            const active = fabricFilter === f
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFabricFilter(f)}
                className={`shrink-0 h-8 px-4 rounded-full text-xs font-extrabold border transition btn-press ${
                  active
                    ? 'bg-[#6b1d45] text-white border-[#6b1d45]'
                    : 'bg-white text-[#6c5a65] border-[#6b1d45]/15 hover:border-[#6b1d45]/40'
                }`}
              >
                {f === 'all' ? 'الكل' : f}
              </button>
            )
          })}
        </div>
      </div>

      {/* Product Grid (First thing shoppers see!) */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="bg-white rounded-2xl border border-[#6b1d45]/8 overflow-hidden animate-pulse">
              <div className="aspect-[3/4] bg-[#eadde4]" />
              <div className="p-3 space-y-2">
                <div className="h-3 bg-[#eadde4] rounded w-1/2" />
                <div className="h-4 bg-[#eadde4] rounded w-4/5" />
                <div className="h-4 bg-[#eadde4] rounded w-2/5" />
                <div className="h-9 bg-[#eadde4] rounded-full w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : errorMsg ? (
        <div className="card-luxury p-8 text-center text-sm font-bold text-[#be123c]">
          {errorMsg}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card-luxury p-8 text-center text-sm text-[#6c5a65]">
          لا توجد موديلات مطابقة للبحث حالياً.
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {filtered.map((product) => (
            <ProductCard key={product.ref} product={product} />
          ))}
        </div>
      )}

      {/* Trust Strip moved BELOW the product grid */}
      <div className="pt-4">
        <TrustStrip />
      </div>

      {/* Brand Story / Hero moved cleanly BELOW the catalog above the Footer */}
      <section className="rounded-3xl bg-gradient-to-l from-[#6b1d45] to-[#4f1332] text-white p-5 sm:p-7 shadow-sm border border-[#b8860b]/30">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-[#fef3c7] text-xs font-extrabold">
              <Sparkles className="w-3.5 h-3.5 text-[#fbbf24]" />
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
            className="h-11 px-5 rounded-full bg-white text-[#6b1d45] hover:bg-[#fef7e0] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shrink-0 transition btn-press"
          >
            <InstagramIcon className="w-4 h-4" />
            <span>تابعينا على إنستغرام</span>
          </a>
        </div>
      </section>
    </div>
  )
}
