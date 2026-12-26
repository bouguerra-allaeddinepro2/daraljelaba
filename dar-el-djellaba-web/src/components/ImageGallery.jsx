import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Sparkles, Maximize2, X } from 'lucide-react'
import { isColorOutOfStock, parseColorToken, resolveColorImage } from '../data/colorSwatches'

export default function ImageGallery({
  images = [],
  productName,
  productRef,
  selectedColor = '',
  colorImages = {},
  outOfStockColors = [],
}) {
  const [activeIdx, setActiveIdx] = useState(0)
  const [lightbox, setLightbox] = useState(false)

  const hasImages = images && images.length > 0
  const mappedUrl = resolveColorImage(colorImages, selectedColor)
  const parsedColor = selectedColor ? parseColorToken(selectedColor) : null
  const colorSoldOut = isColorOutOfStock(outOfStockColors, selectedColor)

  // Switch displayed image smoothly whenever the shopper picks a color mapped to an image
  useEffect(() => {
    if (!mappedUrl || !hasImages) return
    const idx = images.indexOf(mappedUrl)
    if (idx >= 0) {
      setActiveIdx(idx)
    }
  }, [mappedUrl, images, hasImages])

  // Keyboard navigation in gallery lightbox
  useEffect(() => {
    if (!lightbox) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setLightbox(false)
      } else if (e.key === 'ArrowRight' && images.length > 1) {
        setActiveIdx((i) => (i - 1 + images.length) % images.length)
      } else if (e.key === 'ArrowLeft' && images.length > 1) {
        setActiveIdx((i) => (i + 1) % images.length)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox, images.length])

  const safeIdx = hasImages ? Math.min(activeIdx, images.length - 1) : 0
  const current = mappedUrl && !images.includes(mappedUrl)
    ? mappedUrl
    : hasImages
    ? images[safeIdx]
    : null

  const prev = () => setActiveIdx((i) => (i - 1 + images.length) % images.length)
  const next = () => setActiveIdx((i) => (i + 1) % images.length)

  return (
    <div className="space-y-2.5">
      <div
        className="relative aspect-[4/5] md:aspect-[3/4] rounded-2xl overflow-hidden bg-gradient-to-br from-[#6b1d45] to-[#4f1332] border-2 transition-[border-color] duration-300"
        style={{
          borderColor: parsedColor ? `${parsedColor.hex}55` : 'rgba(107, 29, 69, 0.12)',
        }}
      >
        {current ? (
          <>
            <img
              key={current}
              src={current}
              alt={parsedColor ? `${productName} - ${parsedColor.name}` : productName}
              fetchPriority={safeIdx === 0 ? 'high' : 'auto'}
              loading={safeIdx === 0 ? 'eager' : 'lazy'}
              className="w-full h-full object-cover object-top cursor-zoom-in transition-opacity duration-300"
              onClick={() => setLightbox(true)}
            />
            <button
              type="button"
              onClick={() => setLightbox(true)}
              className="absolute bottom-3 left-3 min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-[#24171f]/75 text-white flex items-center justify-center backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-1 focus-visible:ring-offset-[#24171f]"
              aria-label="تكبير الصورة"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-white">
            <div className="w-16 h-16 rounded-3xl bg-[#b8860b]/25 border border-[#f5d78e]/40 flex items-center justify-center mb-3">
              <Sparkles className="w-8 h-8 text-[#f5d78e]" />
            </div>
            <div className="text-lg font-extrabold text-[#f5d78e]">دار الجلابة — برج بوعريريج</div>
            <div className="text-sm text-white/85 mt-1">{productName}</div>
            <div className="mt-2 px-3 py-1 rounded-full bg-white/15 text-xs font-bold" dir="ltr">
              Ref #{productRef}
            </div>
          </div>
        )}

        {/* Selected Color Live Badge */}
        {parsedColor && parsedColor.name && (
          <div
            aria-live="polite"
            className="absolute top-3 right-3 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-sm shadow-sm border border-[#6b1d45]/15 flex items-center gap-2 text-xs font-extrabold text-[#24171f]"
          >
            <span
              className={`w-3.5 h-3.5 rounded-full shrink-0 ${
                parsedColor.isLight ? 'border border-[#24171f]/30' : 'border border-black/10'
              }`}
              style={{ backgroundColor: parsedColor.hex }}
              aria-hidden="true"
            />
            <span className={colorSoldOut ? 'line-through text-[#6c5a65]' : ''}>
              {mappedUrl ? parsedColor.name : `اللون المختار: ${parsedColor.name}`}
            </span>
            {colorSoldOut && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#ffe4e6] text-[#be123c] text-xs font-extrabold">
                نفد
              </span>
            )}
          </div>
        )}

        {hasImages && images.length > 1 && (
          <>
            <span
              className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-[#24171f]/75 text-white text-xs font-extrabold tabular-nums backdrop-blur-sm"
              dir="ltr"
            >
              {safeIdx + 1} / {images.length}
            </span>
            <button
              type="button"
              onClick={prev}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-white/90 text-[#6b1d45] flex items-center justify-center shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1"
              aria-label="الصورة السابقة"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={next}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-white/90 text-[#6b1d45] flex items-center justify-center shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1"
              aria-label="الصورة التالية"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {hasImages && images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-0.5">
          {images.map((src, idx) => (
            <button
              key={`${src.slice(0, 48)}-${idx}`}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-label={`عرض الصورة ${idx + 1}`}
              aria-current={idx === safeIdx ? 'true' : undefined}
              className={`w-16 h-20 shrink-0 rounded-xl overflow-hidden border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1 ${
                idx === safeIdx ? 'border-[#6b1d45]' : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <img
                src={src}
                alt={`${productName} ${idx + 1}`}
                loading="lazy"
                className="w-full h-full object-cover object-top"
              />
            </button>
          ))}
        </div>
      )}

      {lightbox && current && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`معاينة صورة ${productName}`}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 overscroll-contain"
          onClick={() => setLightbox(false)}
        >
          <button
            type="button"
            onClick={() => setLightbox(false)}
            className="absolute top-4 left-4 min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-white/20 text-white flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            aria-label="إغلاق المعاينة"
          >
            <X className="w-5 h-5" />
          </button>
          {hasImages && images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  prev()
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-white/20 text-white flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                aria-label="الصورة السابقة"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  next()
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-white/20 text-white flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                aria-label="الصورة التالية"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            </>
          )}
          <img
            src={current}
            alt={parsedColor ? `${productName} - ${parsedColor.name}` : productName}
            className="max-w-full max-h-[90vh] object-contain rounded-xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  )
}
