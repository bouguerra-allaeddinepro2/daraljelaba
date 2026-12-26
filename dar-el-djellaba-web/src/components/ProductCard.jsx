import { useState } from 'react'
import { Link } from '../lib/router'
import { Sparkles } from 'lucide-react'
import { formatDZD } from '../lib/format'
import { isColorOutOfStock, parseColorToken, resolveColorImage } from '../data/colorSwatches'

export default function ProductCard({ product, variantCard = null, priority = false }) {
  const [previewColor, setPreviewColor] = useState('')

  const isVariant = Boolean(variantCard?.isVariantCard && variantCard?.variant)
  const activeVariant = isVariant ? variantCard.variant : null

  const qty = isVariant ? Number(activeVariant.stock) || 0 : Number(product.availableQty) || 0
  const soldOut = qty <= 0
  const lowStock = !soldOut && qty <= 5
  const colors = Array.isArray(product.colors) ? product.colors : []
  const colorImages = product.color_images || {}
  const outOfStockColors = Array.isArray(product.out_of_stock_colors)
    ? product.out_of_stock_colors
    : []

  const mappedPreview = !isVariant && previewColor ? resolveColorImage(colorImages, previewColor) : ''
  const cover = isVariant
    ? variantCard.coverImage || product.images?.[0]
    : mappedPreview || product.images?.[0]
  const secondImage = isVariant
    ? variantCard.secondImage || ''
    : !mappedPreview
    ? product.images?.[1]
    : ''

  const cardTo = isVariant
    ? variantCard.to
    : `/product/${encodeURIComponent(product.ref)}`
  const cardTitle = isVariant ? variantCard.displayName : product.name

  const metaParts = []
  if (product.fabric && product.fabric.trim()) metaParts.push(product.fabric.trim())
  if (product.ref) metaParts.push(`#${product.ref}`)
  const metaText = metaParts.join(' • ')

  const lowStockLabel = qty === 1 ? 'آخر قطعة' : `متبقي ${qty}`
  const visibleColors = isVariant ? [] : colors.slice(0, 5)
  const extraColors = isVariant ? 0 : Math.max(0, colors.length - visibleColors.length)

  return (
    <Link
      to={cardTo}
      className="bg-white rounded-2xl border border-[#6b1d45]/10 shadow-[0_2px_10px_rgba(107,29,69,0.03)] overflow-hidden flex flex-col justify-between group btn-press hover:border-[#6b1d45]/25 hover:shadow-[0_6px_20px_rgba(107,29,69,0.08)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1"
    >
      <div>
        {/* 100% Clean unobstructed portrait image */}
        <div className="relative aspect-[3/4] bg-gradient-to-br from-[#6b1d45] to-[#4f1332] overflow-hidden">
          {cover ? (
            <>
              <img
                src={cover}
                alt={
                  isVariant
                    ? cardTitle
                    : previewColor
                    ? `${product.name} - ${parseColorToken(previewColor).name}`
                    : product.name
                }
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
            <div className="absolute inset-x-0 bottom-0 py-1.5 bg-[#24171f]/75 backdrop-blur-[2px] text-center text-white text-xs font-bold">
              {isVariant ? 'نفد هذا اللون' : 'نفذت الكمية'}
            </div>
          )}
        </div>

        {/* Clean minimal info block — min 12px text */}
        <div className="p-3 pb-2 space-y-1 text-right">
          <div className="flex items-center justify-between gap-1.5 text-xs min-h-[18px]">
            <span className="text-[#6c5a65] truncate">{metaText}</span>
            {lowStock && (
              <span className="text-[#6b1d45] font-bold shrink-0">
                {lowStockLabel}
              </span>
            )}
          </div>

          <h3 className="text-sm font-bold text-[#24171f] leading-snug line-clamp-2 min-h-[38px]">
            {cardTitle}
          </h3>

          <div className="text-base font-extrabold text-[#24171f] tabular-nums pt-0.5">
            {formatDZD(product.salePrice)}
          </div>

          {/* Clean Kiabi.dz-style color count line on variant cards (e.g. '3 ألوان') */}
          {isVariant && activeVariant && (() => {
            const totalColors = Array.isArray(product.color_variants) ? product.color_variants.length : 1
            return (
              <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`w-3 h-3 rounded-full shrink-0 ${
                      activeVariant.isLight ? 'border border-[#24171f]/35' : 'border border-black/15'
                    }`}
                    style={{ backgroundColor: activeVariant.hex }}
                    aria-hidden="true"
                  />
                  <span className={`font-bold truncate ${activeVariant.isOutOfStock ? 'line-through text-[#6c5a65]' : 'text-[#24171f]'}`}>
                    {activeVariant.name}
                  </span>
                </div>
                {totalColors > 1 && (
                  <span className="text-xs font-semibold text-[#6c5a65] shrink-0">
                    {totalColors === 2 ? 'لونان' : `${totalColors} ألوان`}
                  </span>
                )}
              </div>
            )
          })()}

          {/* Legacy interactive color swatch dots */}
          {visibleColors.length > 0 && (
            <div
              className="flex items-center gap-1.5 pt-1"
              aria-label="الألوان المتوفرة"
            >
              {visibleColors.map((rawColor) => {
                const sw = parseColorToken(rawColor)
                const isSelected = previewColor === rawColor
                const colorGone = isColorOutOfStock(outOfStockColors, rawColor)
                const hasImg = Boolean(resolveColorImage(colorImages, rawColor))
                return (
                  <button
                    key={rawColor}
                    type="button"
                    title={colorGone ? `${sw.name} (نفد)` : sw.name}
                    aria-label={
                      colorGone
                        ? `اللون ${sw.name} نفد من المخزون`
                        : `معاينة لون ${sw.name}`
                    }
                    aria-pressed={isSelected}
                    onMouseEnter={() => {
                      if (hasImg) setPreviewColor(rawColor)
                    }}
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      setPreviewColor((prev) => (prev === rawColor ? '' : rawColor))
                    }}
                    className={`relative w-6 h-6 rounded-full flex items-center justify-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1 ${
                      colorGone ? 'opacity-45' : ''
                    } ${
                      isSelected
                        ? 'ring-2 ring-[#6b1d45] ring-offset-1 scale-110'
                        : 'hover:scale-110'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full block ${
                        sw.isLight ? 'border border-[#24171f]/35' : 'border border-black/15'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                    {colorGone && (
                      <span
                        aria-hidden="true"
                        className="absolute w-5 h-[2px] bg-[#be123c] rotate-45 rounded-full"
                      />
                    )}
                  </button>
                )
              })}
              {extraColors > 0 && (
                <span className="text-xs font-bold text-[#6c5a65] tabular-nums" dir="ltr">
                  +{extraColors}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Full-width rounded-full CTA button — 44px min height */}
      <div className="px-3 pb-3 pt-1">
        {soldOut ? (
          <span className="w-full min-h-[44px] rounded-full bg-[#eae6e8] text-[#6c5a65] text-xs font-bold flex items-center justify-center">
            {isVariant ? 'نفد هذا اللون' : 'نفذت الكمية'}
          </span>
        ) : (
          <span className="w-full min-h-[44px] rounded-full bg-[#6b1d45] group-hover:bg-[#4f1332] text-white text-xs font-extrabold flex items-center justify-center transition">
            اطلبي الآن
          </span>
        )}
      </div>
    </Link>
  )
}
