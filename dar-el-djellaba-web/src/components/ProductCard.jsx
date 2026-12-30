import { Link } from '../lib/router'
import { Sparkles } from 'lucide-react'
import { formatDZD } from '../lib/format'

export default function ProductCard({
  product,
  variantCard = null,
  sizeOverride = null,
  priority = false,
}) {
  const isVariant = Boolean(variantCard?.isVariantCard && variantCard?.variant)
  const activeVariant = isVariant ? variantCard.variant : sizeOverride?.variant || null

  const qty = isVariant
    ? Number(activeVariant.stock) || 0
    : sizeOverride
    ? Number(sizeOverride.qty) || 0
    : Number(product.availableQty) || 0
  const soldOut = qty <= 0
  const lowStock = !soldOut && qty <= 5

  const cover = isVariant
    ? variantCard.coverImage || product.images?.[0]
    : sizeOverride?.coverImage || product.images?.[0]
  const secondImage = isVariant
    ? variantCard.secondImage || ''
    : sizeOverride?.secondImage ?? (product.images?.[1] || '')

  const cardTo = isVariant
    ? variantCard.to
    : sizeOverride?.to || `/product/${encodeURIComponent(product.ref)}`
  const cardTitle = isVariant ? variantCard.displayName : product.name

  const metaParts = []
  if (product.fabric && product.fabric.trim()) metaParts.push(product.fabric.trim())
  const fabricText = metaParts.join(' • ')
  const lowStockLabel = qty === 1 ? 'باقية قطعة واحدة' : `متبقي ${qty}`

  return (
    <Link
      to={cardTo}
      className="bg-white rounded-2xl border border-[#162447]/10 shadow-[0_2px_10px_rgba(22,36,71,0.03)] overflow-hidden flex flex-col justify-between group btn-press hover:border-[#162447]/25 hover:shadow-[0_6px_20px_rgba(22,36,71,0.08)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447] focus-visible:ring-offset-1"
    >
      <div>
        {/* Clean portrait photo */}
        <div className="relative aspect-[3/4] bg-gradient-to-br from-[#162447] to-[#0f1a36] overflow-hidden">
          {cover ? (
            <>
              <img
                src={cover}
                alt={isVariant ? cardTitle : product.name}
                loading={priority ? 'eager' : 'lazy'}
                fetchPriority={priority ? 'high' : 'auto'}
                className={`w-full h-full object-cover object-top transition duration-500 ${
                  secondImage
                    ? 'group-hover:opacity-0'
                    : 'group-hover:scale-[1.03]'
                }`}
              />
              {secondImage && (
                <img
                  src={secondImage}
                  alt={cardTitle}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover object-top opacity-0 group-hover:opacity-100 transition duration-500"
                />
              )}
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-white">
              <div className="w-12 h-12 rounded-2xl bg-[#b8860b]/25 border border-[#f5d78e]/40 flex items-center justify-center mb-2">
                <Sparkles className="w-6 h-6 text-[#f5d78e]" />
              </div>
              <div className="text-xs font-extrabold text-[#f5d78e]">دار الجلابة</div>
              <div className="text-xs text-white/85 mt-1" dir="ltr">
                #{product.ref}
              </div>
            </div>
          )}

          {/* Subtle bottom overlay strip ONLY when sold out */}
          {soldOut && (
            <div className="absolute inset-x-0 bottom-0 py-1.5 bg-[#111827]/75 backdrop-blur-[2px] text-center text-white text-xs font-bold">
              {isVariant ? 'نفد هذا اللون' : 'نفذت الكمية'}
            </div>
          )}
        </div>

        {/* Compact clean info block (no extra color row, prominent DA price) */}
        <div className="px-2.5 pt-2 pb-1.5 space-y-1 text-right">
          <div className="flex items-center justify-between gap-1 text-xs leading-tight min-h-[16px]">
            <span className="text-[#5b6475] truncate flex items-center gap-1 min-w-0">
              {fabricText && <span className="truncate">{fabricText}</span>}
              {fabricText && product.ref && <span aria-hidden="true">•</span>}
              {product.ref && (
                <span className="shrink-0 tabular-nums font-semibold" dir="ltr">
                  #{product.ref}
                </span>
              )}
            </span>
            {lowStock && (
              <span className="text-[#162447] font-bold shrink-0">
                {lowStockLabel}
              </span>
            )}
          </div>

          <h3 className="text-xs sm:text-sm font-bold text-[#111827] leading-snug line-clamp-1">
            {cardTitle}
          </h3>

          <div className="pt-0.5 text-right">
            <span
              className="text-base sm:text-lg font-extrabold text-[#162447] tabular-nums tracking-tight inline-block"
              dir="ltr"
            >
              {formatDZD(product.salePrice)}
            </span>
          </div>
        </div>
      </div>

      {/* Compact full-width CTA button */}
      <div className="px-2.5 pb-2.5 pt-1">
        {soldOut ? (
          <span className="w-full min-h-[40px] rounded-full bg-[#e5e0d8] text-[#5b6475] text-xs font-bold flex items-center justify-center">
            {isVariant ? 'نفد هذا اللون' : 'نفذت الكمية'}
          </span>
        ) : (
          <span className="w-full min-h-[40px] rounded-full bg-[#162447] group-hover:bg-[#0f1a36] text-white text-xs font-extrabold flex items-center justify-center transition">
            اطلبي الآن
          </span>
        )}
      </div>
    </Link>
  )
}
