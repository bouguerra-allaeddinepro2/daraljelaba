import { Link } from '../lib/router'
import { MessageCircle } from 'lucide-react'
import { buildWhatsAppUrl } from '../lib/format'
import InstagramIcon from './InstagramIcon'

const INSTAGRAM_URL = 'https://www.instagram.com/je_laba?gwpx=aThpbTY4NDU3b3li'

export default function Header() {
  return (
    <header className="sticky top-0 z-40">
      {/* Slim heritage announcement bar */}
      <div className="bg-[var(--color-brand)] text-[#F7EFE0] text-[12px] font-semibold text-center py-1.5 px-3">
        مرحبا بيك في دار الجلابة — توصيل مع Anderson لـ 58 ولاية وتخلصي كي توصلك
      </div>

      {/* Clean ivory-white boutique header */}
      <div className="bg-white/95 backdrop-blur-md border-b border-[var(--color-line)] shadow-[0_2px_12px_rgba(28,21,24,0.04)]">
        <div className="max-w-6xl mx-auto px-4 h-15 sm:h-16 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-3 min-w-0 group">
            <img
              src="/icon.png"
              alt="شعار دار الجلابة"
              className="w-10 h-10 shrink-0 rounded-full object-cover border border-[var(--color-accent)]/45 shadow-sm transition-transform duration-200 group-hover:scale-105"
            />
            <div className="min-w-0">
              <div className="font-display text-lg sm:text-[22px] font-bold text-[var(--color-brand)] leading-none truncate">
                دار الجلابة
              </div>
              <div
                className="text-[11px] font-medium text-[var(--color-accent-dark)] leading-tight mt-0.5 truncate"
                dir="ltr"
              >
                Dar El Djellaba
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="إنستغرام دار الجلابة"
              className="w-10 h-10 rounded-full border border-[var(--color-line-strong)] text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] flex items-center justify-center btn-press"
            >
              <InstagramIcon className="w-4 h-4" />
            </a>
            <a
              href={buildWhatsAppUrl('السلام عليكم، حبيت نسقسي على جلابات دار الجلابة')}
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 px-4 rounded-full bg-[var(--color-brand)] hover:bg-[var(--color-brand-dark)] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 btn-press"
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
