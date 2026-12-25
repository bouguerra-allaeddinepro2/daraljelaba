import { Link } from '../lib/router'
import { MessageCircle } from 'lucide-react'
import { buildWhatsAppUrl } from '../lib/format'
import InstagramIcon from './InstagramIcon'

const INSTAGRAM_URL = 'https://www.instagram.com/je_laba?gwpx=aThpbTY4NDU3b3li'

export default function Header() {
  return (
    <header className="sticky top-0 z-40">
      {/* Slim editorial announcement bar (Foulla-inspired) */}
      <div className="bg-[#6b1d45] text-[#fef7e0] text-[11px] font-bold text-center py-1.5 px-3 tracking-wide">
        مرحباً بكم في دار الجلابة • توصيل 58 ولاية والدفع عند الاستلام
      </div>

      {/* Clean white luxury header with real brand logo */}
      <div className="bg-white/95 backdrop-blur border-b border-[#6b1d45]/10 shadow-[0_2px_10px_rgba(107,29,69,0.04)]">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-4 h-14 sm:h-16 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2.5 min-w-0 group">
            <img
              src="/icon.png"
              alt="شعار دار الجلابة"
              className="w-10 h-10 shrink-0 rounded-full object-cover border border-[#b8860b]/45 shadow-sm group-hover:scale-105 transition"
            />
            <div className="min-w-0">
              <div className="text-[15px] sm:text-base font-extrabold text-[#6b1d45] leading-tight truncate">
                دار الجلابة
              </div>
              <div
                className="text-[9px] sm:text-[10px] font-bold text-[#b8860b] tracking-[0.14em] leading-none mt-0.5 truncate"
                dir="ltr"
              >
                DAR EL DJELLABA
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="إنستغرام دار الجلابة"
              className="w-9 h-9 rounded-full border border-[#6b1d45]/15 text-[#6b1d45] hover:bg-[#f5e6ee] flex items-center justify-center transition btn-press"
            >
              <InstagramIcon className="w-4 h-4" />
            </a>
            <a
              href={buildWhatsAppUrl('السلام عليكم، أود الاستفسار عن جلابات دار الجلابة')}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3 sm:px-3.5 rounded-full bg-[#6b1d45] hover:bg-[#4f1332] text-white text-xs font-extrabold flex items-center gap-1.5 transition btn-press"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>واتساب</span>
            </a>
          </div>
        </div>
      </div>
    </header>
  )
}
