import { useState } from 'react'
import { ChevronLeft, ChevronRight, Sparkles, Maximize2, X } from 'lucide-react'

export default function ImageGallery({ images = [], productName, productRef }) {
  const [activeIdx, setActiveIdx] = useState(0)
  const [lightbox, setLightbox] = useState(false)

  const hasImages = images && images.length > 0
  const safeIdx = hasImages ? Math.min(activeIdx, images.length - 1) : 0
  const current = hasImages ? images[safeIdx] : null

  const prev = () => setActiveIdx((i) => (i - 1 + images.length) % images.length)
  const next = () => setActiveIdx((i) => (i + 1) % images.length)

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/5] md:aspect-[3/4] rounded-2xl overflow-hidden bg-gradient-to-br from-[var(--color-brand)] to-[var(--color-brand-dark)] border border-[var(--color-line)] shadow-sm">
        {current ? (
          <>
            <img
              src={current}
              alt={productName}
              fetchPriority={safeIdx === 0 ? 'high' : 'auto'}
              loading={safeIdx === 0 ? 'eager' : 'lazy'}
              className="w-full h-full object-cover object-top cursor-zoom-in"
              onClick={() => setLightbox(true)}
            />
            <button
              type="button"
              onClick={() => setLightbox(true)}
              className="absolute bottom-3 left-3 w-10 h-10 rounded-full bg-[#1C1518]/70 text-white flex items-center justify-center backdrop-blur-sm hover:bg-[#1C1518]/85 btn-press"
              aria-label="تكبير الصورة"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-white">
            <div className="w-16 h-16 rounded-3xl bg-[#E5C98B]/20 border border-[#E5C98B]/40 flex items-center justify-center mb-3">
              <Sparkles className="w-8 h-8 text-[#E5C98B]" />
            </div>
            <div className="font-display text-2xl font-bold text-[#F7EFE0]">دار الجلابة</div>
            <div className="text-sm text-white/85 mt-1">{productName}</div>
            <div className="mt-2.5 px-3.5 py-1 rounded-full bg-white/15 text-xs font-bold tabular-nums" dir="ltr">
              Ref #{productRef}
            </div>
          </div>
        )}

        {hasImages && images.length > 1 && (
          <>
            <span
              className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-[#1C1518]/70 text-white text-xs font-bold tabular-nums backdrop-blur-sm"
              dir="ltr"
            >
              {safeIdx + 1} / {images.length}
            </span>
            <button
              type="button"
              onClick={prev}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-[var(--color-brand)] flex items-center justify-center shadow-md hover:bg-white btn-press"
              aria-label="الصورة السابقة"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={next}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-[var(--color-brand)] flex items-center justify-center shadow-md hover:bg-white btn-press"
              aria-label="الصورة التالية"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {hasImages && images.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto hide-scrollbar pb-1">
          {images.map((src, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-label={`عرض صورة ${idx + 1}`}
              className={`w-16 h-20 shrink-0 rounded-xl overflow-hidden border-2 transition-opacity duration-200 ${
                idx === safeIdx
                  ? 'border-[var(--color-accent)] opacity-100 shadow-sm'
                  : 'border-transparent opacity-65 hover:opacity-100'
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
          className="fixed inset-0 z-50 bg-[#1C1518]/92 flex items-center justify-center p-4"
          onClick={() => setLightbox(false)}
        >
          <button
            type="button"
            onClick={() => setLightbox(false)}
            className="absolute top-4 left-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center btn-press"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={current}
            alt={productName}
            className="max-w-full max-h-[90vh] object-contain rounded-xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  )
}
