import { useEffect, useMemo, useState } from 'react'
import { Search, Sparkles, X } from 'lucide-react'
import { fetchPublicCatalog } from '../lib/supabase'
import ProductCard from '../components/ProductCard'
import TrustStrip from '../components/TrustStrip'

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
    <div className="max-w-6xl mx-auto px-4 py-5 space-y-5">
      {/* Hero Banner */}
      <section className="rounded-3xl bg-gradient-to-l from-[#6b1d45] to-[#4f1332] text-white p-5 sm:p-7 shadow-md border border-[#b8860b]/35">
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#b8860b]/25 border border-[#fef3c7]/30 text-[#fef3c7] text-[11px] font-extrabold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>تشكيلة دار الجلابة — برج بوعريريج</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold leading-snug">
            أرقى الجلابات النسائية بتوصيل سريع لـ 58 ولاية
          </h1>
          <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
            اختاري الموديل والمقاس واطلبي مباشرة بدون بطاقة بنكية — الدفع عند الاستلام مع حق المعاينة.
          </p>
        </div>
      </section>

      {isDemo && (
        <div className="px-4 py-2.5 rounded-2xl bg-[#fef7e0] border border-[#b8860b]/30 text-[#926800] text-xs font-bold">
          وضع المعاينة المحلية: أضيفي قيم <span dir="ltr">.env</span> لربط الموقع ببيانات متجرك الحية في Supabase.
        </div>
      )}

      <TrustStrip compact />

      {/* Search & Fabric Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#6c5a65] absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحثي برقم الموديل (6401) أو اسم القماش..."
            className="w-full h-11 pr-10 pl-9 rounded-2xl bg-white border border-[#6b1d45]/15 text-sm font-bold placeholder:font-normal focus:outline-none focus:border-[#6b1d45]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#f8f5f7] text-[#6c5a65] flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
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
                className={`shrink-0 h-9 px-4 rounded-full text-xs font-extrabold border transition btn-press ${
                  active
                    ? 'bg-[#6b1d45] text-white border-[#6b1d45]'
                    : 'bg-white text-[#6c5a65] border-[#6b1d45]/15'
                }`}
              >
                {f === 'all' ? 'كل الموديلات' : f}
              </button>
            )
          })}
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="card-luxury overflow-hidden animate-pulse">
              <div className="aspect-[3/4] bg-[#eadde4]" />
              <div className="p-3 space-y-2">
                <div className="h-3 bg-[#eadde4] rounded w-1/3" />
                <div className="h-4 bg-[#eadde4] rounded w-4/5" />
                <div className="h-5 bg-[#eadde4] rounded w-1/2" />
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
    </div>
  )
}
