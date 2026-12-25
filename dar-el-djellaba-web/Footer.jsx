import { Link } from '../lib/router'
import { MapPin, ShieldCheck, MessageCircle, RefreshCw, ArrowUp } from 'lucide-react'
import { buildWhatsAppUrl } from '../lib/format'
import InstagramIcon from './InstagramIcon'

const INSTAGRAM_URL = 'https://www.instagram.com/je_laba?gwpx=aThpbTY4NDU3b3li'

export default function Footer() {
  const scrollToSection = (id) => {
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <footer className="mt-10 bg-white text-[#24171f] border-t border-[#6b1d45]/12">
      <div className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
        <div className="space-y-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 min-h-[44px] rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1"
          >
            <img
              src="/icon.png"
              alt="شعار دار الجلابة"
              className="w-10 h-10 rounded-full object-cover border border-[#8a6300]/45 shrink-0"
            />
            <div>
              <div className="text-base font-extrabold text-[#6b1d45] leading-tight">دار الجلابة</div>
              <div className="text-xs font-bold text-[#8a6300] tracking-[0.08em]" dir="ltr">
                DAR EL DJELLABA
              </div>
            </div>
          </Link>
          <p className="text-xs text-[#6c5a65] leading-relaxed">
            خبرة أكثر من 30 سنة في الخياطة والتفصيل — النايلي، الشاوي، الوهراني، وكتان مغسول ميشربش. المحل في برج بوعريريج 34000 مع توصيل لـ 58 ولاية.
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="text-sm font-extrabold text-[#6b1d45]">روابط سريعة والضمان</div>
          <nav aria-label="روابط التذييل" className="flex flex-wrap gap-2">
            <Link
              to="/"
              className="min-h-[44px] px-3 rounded-xl bg-[#f8f5f7] hover:bg-[#f5e6ee] text-[#6b1d45] font-bold inline-flex items-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1"
            >
              الكتالوج
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('size-guide-section')}
              className="min-h-[44px] px-3 rounded-xl bg-[#f8f5f7] hover:bg-[#f5e6ee] text-[#6b1d45] font-bold inline-flex items-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1"
            >
              دليل المقاسات
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('policy-section')}
              className="min-h-[44px] px-3 rounded-xl bg-[#f8f5f7] hover:bg-[#f5e6ee] text-[#6b1d45] font-bold inline-flex items-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1"
            >
              سياسة المعاينة والاستبدال
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="min-h-[44px] px-3 rounded-xl border border-[#6b1d45]/20 hover:bg-[#f5e6ee] text-[#6b1d45] font-bold inline-flex items-center gap-1 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span>العودة للأعلى</span>
            </button>
          </nav>
          <ul className="space-y-1.5 text-xs text-[#6c5a65] pt-1">
            <li className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#8a6300] shrink-0" />
              <span>الدفع عند الاستلام مع حق فتح الطرد والمعاينة</span>
            </li>
            <li className="flex items-center gap-1.5">
              <RefreshCw className="w-4 h-4 text-[#8a6300] shrink-0" />
              <span>إمكانية استبدال المقاس خلال 48 ساعة</span>
            </li>
            <li className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#8a6300] shrink-0" />
              <span>محل فعلي في برج بوعريريج 34000</span>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <div className="text-sm font-extrabold text-[#6b1d45]">تواصلي معنا</div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={buildWhatsAppUrl('السلام عليكم، لدي استفسار بخصوص طلبية')}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] h-11 px-4 rounded-full bg-[#15803d] hover:bg-[#166534] text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1"
            >
              <MessageCircle className="w-4 h-4" />
              <span>واتساب</span>
            </a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] h-11 px-4 rounded-full border border-[#6b1d45]/25 text-[#6b1d45] hover:bg-[#f5e6ee] text-xs font-extrabold inline-flex items-center gap-1.5 transition btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1"
            >
              <InstagramIcon className="w-4 h-4" />
              <span dir="ltr">@je_laba</span>
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-[#6b1d45]/10 bg-[#f8f5f7] py-3.5 px-4 text-center text-xs text-[#6c5a65]">
        © {new Date().getFullYear()} دار الجلابة — برج بوعريريج. جميع الحقوق محفوظة.
      </div>
    </footer>
  )
}
