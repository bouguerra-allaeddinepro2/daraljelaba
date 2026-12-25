import { useEffect, useMemo, useState } from 'react'
import { Search, X, Truck, ShieldCheck } from 'lucide-react'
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
        if (active) setErrorMsg(err?.message || 'ما قدرناش نحمّلو الموديلات دروك')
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
    <div className="max-w-6xl mx-auto px-4 pt-5 pb-8 space-y-6">
      {/* Compact boutique header so products appear immediately above the fold */}
      <section className="text-center space-y-2 max-w-2xl mx-auto">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--color-brand)] leading-tight">
          تشكيلة دار الجلابة
        </h1>
        <p className="text-xs sm:text-sm text-[var(--color-muted)] leading-relaxed">
          جلابات نسائية بتصاميم جزائرية متقنة. توصيل سريع مع Anderson لـ 58 ولاية وتخلصي كي توصلك بعد ما تشوفي الكولي.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-xs font-bold text-[var(--color-ink)]">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--color-surface-warm)] border border-[var(--color-line)]">
            <Truck className="w-3.5 h-3.5 text-[var(--color-brand)]" />
            <span>ربط مباشر مع Anderson</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--color-surface-warm)] border border-[var(--color-line)]">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-success)]" />
            <span>تفتحي قبل ما تخلصي</span>
          </span>
        </div>
      </section>

      {isDemo && (
        <div className="px-4 py-2.5 rounded-2xl bg-[var(--color-gold-soft)] border border-[var(--color-accent)]/35 text-[var(--color-amber-ink)] text-xs font-bold text-center">
          وضع المعاينة المحلية: زيدي قيم <span dir="ltr">.env</span> باش يتربط الموقع مع بيانات المحل الحية في Supabase.
        </div>
      )}

      {/* Search & Fabric Filters */}
      <div className="space-y-3">
        <div className="relative max-w-xl mx-auto">
          <Search className="w-4 h-4 text-[var(--color-muted)] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="حوسي برقم الموديل ولا القماش..."
            aria-label="البحث في الموديلات"
            className="w-full h-11 pr-11 pl-10 rounded-full bg-white border border-[var(--color-line-strong)] text-sm font-semibold placeholder:font-normal placeholder:text-[var(--color-muted)] focus:outline-none focus:border-[var(--color-brand)] focus:ring-2 focus:ring-[var(--color-brand)]/15"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="مسح البحث"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[var(--color-surface-warm)] text-[var(--color-ink)] flex items-center justify-center hover:bg-[var(--color-border)] btn-press"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex justify-start sm:justify-center gap-2 overflow-x-auto hide-scrollbar pb-1">
          {fabrics.map((f) => {
            const active = fabricFilter === f
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFabricFilter(f)}
                className={`shrink-0 h-9 px-4 rounded-full text-xs sm:text-sm font-bold border btn-press ${
                  active
                    ? 'bg-[var(--color-brand)] text-white border-[var(--color-brand)] shadow-sm'
                    : 'bg-white text-[var(--color-muted)] border-[var(--color-line-strong)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)]'
                }`}
              >
                {f === 'all' ? 'الكل' : f}
              </button>
            )
          })}
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-white rounded-2xl border border-[var(--color-line)] overflow-hidden animate-pulse"
            >
              <div className="aspect-[3/4] bg-[var(--color-skeleton)]" />
              <div className="p-3.5 space-y-2">
                <div className="h-3 bg-[var(--color-skeleton)] rounded w-1/2" />
                <div className="h-4 bg-[var(--color-skeleton)] rounded w-4/5" />
                <div className="h-4 bg-[var(--color-skeleton)] rounded w-2/5" />
                <div className="h-10 bg-[var(--color-skeleton)] rounded-xl w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : errorMsg ? (
        <div className="card-luxury p-8 text-center text-sm font-bold text-[var(--color-danger)]">
          {errorMsg}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card-luxury p-10 text-center space-y-2">
          <div className="text-sm font-bold text-[var(--color-ink)]">ما كانش موديلات مطابقة للبحث دروك.</div>
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setFabricFilter('all')
            }}
            className="h-9 px-4 rounded-full bg-[var(--color-brand-soft)] text-[var(--color-brand)] text-xs font-bold btn-press"
          >
            وريلي كامل الموديلات
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4">
          {filtered.map((product) => (
            <ProductCard key={product.ref} product={product} />
          ))}
        </div>
      )}

      {/* Trust Strip */}
      <div className="pt-3">
        <TrustStrip />
      </div>

      {/* Heritage Story Banner */}
      <section className="rounded-2xl bg-[var(--color-brand)] text-[var(--color-canvas)] p-6 sm:p-8 border border-[var(--color-accent)]/35 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-bold text-[var(--color-gold-light)]">
              دار الجلابة، برج بوعريريج 34000
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold leading-snug text-white">
              أكثر من 30 سنة خبرة في الخياطة والتفصيل الجزائري
            </h2>
            <p className="text-xs sm:text-sm text-[var(--color-on-dark-muted)] leading-relaxed">
              النايلي، الشاوي، الوهراني وكتان مغسول ما يشربش. اختاري الموديل لي يعجبك واطلبيه أونلاين بتوصيل مع Anderson لـ 58 ولاية وتفتحي الكولي وتشوفيه قبل ما تخلصي.
            </p>
          </div>
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="h-11 px-5 rounded-full bg-[var(--color-gold-soft)] text-[var(--color-brand)] hover:bg-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shrink-0 btn-press"
          >
            <InstagramIcon className="w-4 h-4" />
            <span>تابعينا في إنستغرام</span>
          </a>
        </div>
      </section>
    </div>
  )
}
