import { Link } from '../lib/router'
import { Sparkles } from 'lucide-react'
import { formatDZD } from '../lib/format'

export default function ProductCard({ product }) {
  const qty = Number(product.availableQty) || 0
  const soldOut = qty <= 0
  const lowStock = !soldOut && qty <= 5
  const cover = product.images?.[0]
  const secondImage = product.images?.[1]

  const lowStockLabel = qty === 1 ? 'آخر قطعة' : `بقاو ${qty}`

  return (
    <Link
      to={`/product/${encodeURIComponent(product.ref)}`}
      className="bg-white rounded-2xl border border-[var(--color-line)] shadow-[0_2px_12px_rgba(28,21,24,0.03)] overflow-hidden flex flex-col justify-between group btn-press hover:border-[var(--color-brand)]/35 hover:shadow-[0_8px_24px_rgba(91,22,51,0.09)]"
    >
      <div>
        {/* Clean 3:4 portrait photography */}
        <div className="relative aspect-[3/4] bg-gradient-to-br from-[var(--color-brand)] to-[var(--color-brand-dark)] overflow-hidden">
          {cover ? (
            <>
              <img
                src={cover}
                alt={product.name}
                loading="lazy"
                className={`w-full h-full object-cover object-top transition-transform duration-500 ${
                  secondImage ? 'group-hover:opacity-0' : 'group-hover:scale-[1.03]'
                }`}
              />
              {secondImage && (
                <img
                  src={secondImage}
                  alt={product.name}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover object-top opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                />
              )}
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-white">
              <div className="w-12 h-12 rounded-2xl bg-[#E5C98B]/20 border border-[#E5C98B]/35 flex items-center justify-center mb-2.5">
                <Sparkles className="w-6 h-6 text-[#E5C98B]" />
              </div>
              <div className="font-display text-lg font-bold text-[#F7EFE0]">دار الجلابة</div>
              <div className="text-xs text-white/80 mt-1 tabular-nums" dir="ltr">
                #{product.ref}
              </div>
            </div>
          )}

          {/* Top stock cue only when low stock */}
          {lowStock && (
            <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-white/95 text-[var(--color-brand)] text-[11px] font-bold shadow-sm">
              {lowStockLabel}
            </span>
          )}

          {/* Sold out strip */}
          {soldOut && (
            <div className="absolute inset-x-0 bottom-0 py-2 bg-[#1C1518]/75 backdrop-blur-sm text-center text-white text-xs font-bold">
              خلاص الستوك
            </div>
          )}
        </div>

        {/* Clean boutique product details */}
        <div className="p-3.5 pb-2 space-y-1.5 text-right">
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--color-muted)] min-h-[18px]">
            <span className="truncate">{product.fabric?.trim() || 'موديل جديد'}</span>
            {product.ref && (
              <span className="tabular-nums shrink-0" dir="ltr">
                #{product.ref}
              </span>
            )}
          </div>

          <h3 className="text-sm font-bold text-[var(--color-ink)] leading-snug line-clamp-1">
            {product.name}
          </h3>

          <div
            className="text-[15px] sm:text-base font-extrabold text-[var(--color-brand)] tabular-nums pt-0.5"
            dir="ltr"
          >
            <span className="inline-block w-full text-right">{formatDZD(product.salePrice)}</span>
          </div>
        </div>
      </div>

      {/* Full-width action button */}
      <div className="px-3.5 pb-3.5 pt-1.5">
        {soldOut ? (
          <span className="w-full h-10 rounded-xl bg-[#EAE5DF] text-[var(--color-muted)] text-xs font-bold flex items-center justify-center">
            خلاص الستوك
          </span>
        ) : (
          <span className="w-full h-10 rounded-xl bg-[var(--color-brand)] group-hover:bg-[var(--color-brand-dark)] text-white text-xs sm:text-sm font-bold flex items-center justify-center btn-press">
            اطلبيها دروك
          </span>
        )}
      </div>
    </Link>
  )
}
