import { Link } from '../lib/router'
import { MessageCircle } from 'lucide-react'
import { buildWhatsAppUrl } from '../lib/format'
import InstagramIcon from './InstagramIcon'

const INSTAGRAM_URL = 'https://www.instagram.com/je_laba?gwpx=aThpbTY4NDU3b3li'

export default function Header() {
  return (
    <header className="sticky top-0 z-40">
      {/* Slim editorial announcement bar — min 12px and >=4.5:1 contrast */}
      <div className="bg-[#6b1d45] text-[#f5d78e] text-xs font-bold text-center py-2 px-3 tracking-wide">
        مرحباً بكم في دار الجلابة • توصيل 58 ولاية والدفع عند الاستلام
      </div>

      {/* Clean white luxury header with 44x44px min touch targets */}
      <div className="bg-white/95 backdrop-blur border-b border-[#6b1d45]/10 shadow-[0_2px_10px_rgba(107,29,69,0.04)]">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-4 min-h-[64px] py-2 flex items-center justify-between gap-2">
          <Link
            to="/"
            className="flex items-center gap-2.5 min-w-0 min-h-[44px] pr-0.5 pl-2 rounded-xl group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1"
          >
            <img
              src="/icon.png"
              alt="شعار دار الجلابة"
              className="w-10 h-10 shrink-0 rounded-full object-cover border border-[#8a6300]/45 shadow-sm group-hover:scale-105 transition"
            />
            <div className="min-w-0">
              <div className="text-base font-extrabold text-[#6b1d45] leading-tight truncate">
                دار الجلابة
              </div>
              <div
                className="text-xs font-bold text-[#8a6300] tracking-[0.01em] sm:tracking-[0.08em] leading-none mt-0.5 whitespace-nowrap"
                dir="ltr"
              >
                DAR EL DJELLABA
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="إنستغرام دار الجلابة"
              className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-full border border-[#6b1d45]/20 text-[#6b1d45] hover:bg-[#f5e6ee] flex items-center justify-center transition btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1"
            >
              <InstagramIcon className="w-5 h-5" />
            </a>
            <a
              href={buildWhatsAppUrl('السلام عليكم، أود الاستفسار عن جلابات دار الجلابة')}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] h-11 px-3 sm:px-4 rounded-full bg-[#15803d] hover:bg-[#166534] text-white text-xs font-extrabold flex items-center gap-1.5 transition btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1"
            >
              <MessageCircle className="w-4 h-4" />
              <span>واتساب</span>
            </a>
          </div>
        </div>
      </div>
    </header>
  )
}
