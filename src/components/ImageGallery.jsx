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
              className="w-full h-full object-cover cursor-zoom-in"
              onClick={() => setLightbox(true)}
            />
            <button
              type="button"
              onClick={() => setLightbox(true)}
              className="absolute bottom-3 left-3 w-9 h-9 rounded-full bg-[#24171f]/65 text-white flex items-center justify-center backdrop-blur-sm"
              aria-label="تكبير الصورة"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-white">
            <div className="w-16 h-16 rounded-3xl bg-[#b8860b]/25 border border-[#fef3c7]/35 flex items-center justify-center mb-3">
              <Sparkles className="w-8 h-8 text-[#fbbf24]" />
            </div>
            <div className="text-lg font-extrabold text-[#fef3c7]">دار الجلابة — برج بوعريريج</div>
            <div className="text-sm text-white/80 mt-1">{productName}</div>
            <div className="mt-2 px-3 py-1 rounded-full bg-white/15 text-xs font-bold" dir="ltr">
              Ref #{productRef}
            </div>
          </div>
        )}

        {hasImages && images.length > 1 && (
          <>
            <span
              className="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-full bg-[#24171f]/70 text-white text-[11px] font-extrabold tabular-nums backdrop-blur-sm"
              dir="ltr"
            >
              {safeIdx + 1} / {images.length}
            </span>
            <button
              type="button"
              onClick={prev}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 text-[#6b1d45] flex items-center justify-center shadow"
              aria-label="السابق"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={next}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 text-[#6b1d45] flex items-center justify-center shadow"
              aria-label="التالي"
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
              className={`w-16 h-20 shrink-0 rounded-xl overflow-hidden border-2 transition ${
                idx === safeIdx ? 'border-[#b8860b]' : 'border-transparent opacity-70'
              }`}
            >
              <img
                src={src}
                alt={`${productName} ${idx + 1}`}
                loading="lazy"
                className="w-full h-full object-cover"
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
            className="absolute top-4 left-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center"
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
