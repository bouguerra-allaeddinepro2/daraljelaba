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
    <div className="space-y-2.5">
      <div className="relative aspect-[4/5] md:aspect-[3/4] rounded-2xl overflow-hidden bg-gradient-to-br from-[#6b1d45] to-[#4f1332] border border-[#6b1d45]/10">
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
        <div className="flex gap-2 overflow-x-auto hide-scrollbar">
          {images.map((src, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-label={`عرض الصورة ${idx + 1}`}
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
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightbox(false)}
        >
          <button
            type="button"
            onClick={() => setLightbox(false)}
            className="absolute top-4 left-4 min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-white/20 text-white flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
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
