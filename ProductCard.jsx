import { Link } from '../lib/router'
import { ShoppingBag, Sparkles } from 'lucide-react'
import { formatDZD, formatPiecesArabic } from '../lib/format'

export default function ProductCard({ product }) {
  const qty = Number(product.availableQty) || 0
  const soldOut = qty <= 0
  const lowStock = !soldOut && qty <= 5
  const cover = product.images?.[0]

  return (
    <Link
      to={`/product/${encodeURIComponent(product.ref)}`}
      className="card-luxury overflow-hidden flex flex-col justify-between group btn-press hover:border-[#6b1d45]/30"
    >
      <div>
        <div className="relative aspect-[3/4] bg-gradient-to-br from-[#6b1d45] to-[#4f1332] overflow-hidden">
          {cover ? (
            <img
              src={cover}
              alt={product.name}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-300"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-white">
              <div className="w-12 h-12 rounded-2xl bg-[#b8860b]/25 border border-[#fef3c7]/35 flex items-center justify-center mb-2">
                <Sparkles className="w-6 h-6 text-[#fbbf24]" />
              </div>
              <div className="text-xs font-extrabold text-[#fef3c7]">دار الجلابة</div>
              <div className="text-[11px] text-white/75 mt-1" dir="ltr">
                #{product.ref}
              </div>
            </div>
          )}

          {/* Top badges */}
          <div className="absolute top-2.5 right-2.5 left-2.5 flex items-center justify-between gap-1">
            <span
              className="px-2 py-0.5 rounded-lg bg-[#24171f]/80 text-white text-[10px] font-extrabold tabular-nums backdrop-blur-sm"
              dir="ltr"
            >
              #{product.ref}
            </span>

            {soldOut ? (
              <span className="px-2 py-0.5 rounded-lg bg-[#6c5a65]/90 text-white text-[10px] font-extrabold">
                نفذت الكمية
              </span>
            ) : lowStock ? (
              <span className="px-2 py-0.5 rounded-lg bg-[#fef3c7] text-[#b45309] text-[10px] font-extrabold">
                متبقي {formatPiecesArabic(qty)}
              </span>
            ) : null}
          </div>
        </div>

        <div className="p-3 space-y-1">
          {product.fabric && (
            <span className="inline-block px-2 py-0.5 rounded-md bg-[#f5e6ee] text-[#6b1d45] text-[10px] font-bold">
              {product.fabric}
            </span>
          )}
          <h3 className="text-xs sm:text-sm font-extrabold text-[#24171f] leading-snug line-clamp-2">
            {product.name}
          </h3>
        </div>
      </div>

      <div className="px-2.5 sm:px-3 pb-3 pt-1 flex items-center justify-between gap-1.5">
        <span className="text-[13px] sm:text-base font-extrabold text-[#b8860b] tabular-nums whitespace-nowrap shrink-0">
          {formatDZD(product.salePrice)}
        </span>
        {soldOut ? (
          <span className="h-8 px-2 rounded-xl bg-[#e5e0e3] text-[#6c5a65] text-[10px] sm:text-[11px] font-extrabold inline-flex items-center whitespace-nowrap">
            نفذت الكمية
          </span>
        ) : (
          <span className="h-8 px-2.5 rounded-xl bg-[#6b1d45] text-white text-[10px] sm:text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0">
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>اطلبي</span>
          </span>
        )}
      </div>
    </Link>
  )
}
