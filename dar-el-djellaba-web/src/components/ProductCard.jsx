import { Link } from '../lib/router'
import { Sparkles } from 'lucide-react'
import { formatDZD } from '../lib/format'

export default function ProductCard({ product }) {
  const qty = Number(product.availableQty) || 0
  const soldOut = qty <= 0
  const lowStock = !soldOut && qty <= 5
  const cover = product.images?.[0]
  const secondImage = product.images?.[1]

  const metaParts = []
  if (product.fabric && product.fabric.trim()) metaParts.push(product.fabric.trim())
  if (product.ref) metaParts.push(`#${product.ref}`)
  const metaText = metaParts.join(' • ')

  const lowStockLabel = qty === 1 ? 'آخر قطعة' : `متبقي ${qty}`

  return (
    <Link
      to={`/product/${encodeURIComponent(product.ref)}`}
      className="bg-white rounded-2xl border border-[#6b1d45]/8 shadow-[0_2px_10px_rgba(107,29,69,0.03)] overflow-hidden flex flex-col justify-between group btn-press hover:border-[#6b1d45]/25 hover:shadow-[0_6px_20px_rgba(107,29,69,0.08)] transition"
    >
      <div>
        {/* 100% Clean unobstructed portrait image (Foulla-inspired) */}
        <div className="relative aspect-[3/4] bg-gradient-to-br from-[#6b1d45] to-[#4f1332] overflow-hidden">
          {cover ? (
            <>
              <img
                src={cover}
                alt={product.name}
                loading="lazy"
                className={`w-full h-full object-cover object-top transition duration-500 ${
                  secondImage
                    ? 'group-hover:opacity-0'
                    : 'group-hover:scale-[1.03]'
                }`}
              />
              {secondImage && (
                <img
                  src={secondImage}
                  alt={product.name}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover object-top opacity-0 group-hover:opacity-100 transition duration-500"
                />
              )}
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-white">
              <div className="w-12 h-12 rounded-2xl bg-[#b8860b]/20 border border-[#fef3c7]/35 flex items-center justify-center mb-2">
                <Sparkles className="w-6 h-6 text-[#fbbf24]" />
              </div>
              <div className="text-xs font-extrabold text-[#fef3c7]">دار الجلابة</div>
              <div className="text-[11px] text-white/75 mt-1" dir="ltr">
                #{product.ref}
              </div>
            </div>
          )}

          {/* Subtle bottom overlay strip ONLY when sold out */}
          {soldOut && (
            <div className="absolute inset-x-0 bottom-0 py-1.5 bg-[#24171f]/65 backdrop-blur-[2px] text-center text-white text-[11px] font-bold">
              نفذت الكمية
            </div>
          )}
        </div>

        {/* Clean minimal info block */}
        <div className="p-3 pb-2 space-y-1 text-right">
          {/* Line 1: subtle fabric • #ref + quiet low-stock note */}
          <div className="flex items-center justify-between gap-1.5 text-[10px] sm:text-[11px] min-h-[16px]">
            <span className="text-[#6c5a65] truncate">{metaText}</span>
            {lowStock && (
              <span className="text-[#6b1d45] font-bold shrink-0">
                {lowStockLabel}
              </span>
            )}
          </div>

          {/* Line 2: Model name */}
          <h3 className="text-xs sm:text-[13px] font-bold text-[#24171f] leading-snug line-clamp-1">
            {product.name}
          </h3>

          {/* Line 3: Price alone on its own line in DZD */}
          <div
            className="text-sm sm:text-[15px] font-extrabold text-[#24171f] tabular-nums pt-0.5"
            dir="ltr"
          >
            <span className="inline-block w-full text-right">{formatDZD(product.salePrice)}</span>
          </div>
        </div>
      </div>

      {/* Line 4: Full-width rounded-full CTA button */}
      <div className="px-3 pb-3 pt-1">
        {soldOut ? (
          <span className="w-full h-9 rounded-full bg-[#eae6e8] text-[#6c5a65] text-xs font-bold flex items-center justify-center">
            نفذت الكمية
          </span>
        ) : (
          <span className="w-full h-9 rounded-full bg-[#6b1d45] group-hover:bg-[#4f1332] text-white text-xs font-extrabold flex items-center justify-center transition">
            اطلبي الآن
          </span>
        )}
      </div>
    </Link>
  )
}
