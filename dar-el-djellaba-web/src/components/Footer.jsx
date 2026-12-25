import { MapPin, ShieldCheck, MessageCircle, RefreshCw } from 'lucide-react'
import { buildWhatsAppUrl } from '../lib/format'
import InstagramIcon from './InstagramIcon'

const INSTAGRAM_URL = 'https://www.instagram.com/je_laba?gwpx=aThpbTY4NDU3b3li'

export default function Footer() {
  return (
    <footer className="mt-10 bg-white text-[#24171f] border-t border-[#6b1d45]/12">
      <div className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2.5">
            <img
              src="/icon.png"
              alt="شعار دار الجلابة"
              className="w-10 h-10 rounded-full object-cover border border-[#b8860b]/40 shrink-0"
            />
            <div>
              <div className="text-base font-extrabold text-[#6b1d45] leading-tight">دار الجلابة</div>
              <div className="text-[10px] font-bold text-[#b8860b] tracking-[0.14em]" dir="ltr">
                DAR EL DJELLABA
              </div>
            </div>
          </div>
          <p className="text-[#6c5a65] leading-relaxed">
            خبرة أكثر من 30 سنة في الخياطة والتفصيل — النايلي، الشاوي، الوهراني، وكتان مغسول ميشربش. المحل في برج بوعريريج 34000 مع توصيل لـ 58 ولاية.
          </p>
        </div>

        <div className="space-y-2">
          <div className="text-sm font-extrabold text-[#6b1d45]">الضمان وسياسة الاستبدال</div>
          <ul className="space-y-1.5 text-[#6c5a65]">
            <li className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#b8860b] shrink-0" />
              <span>الدفع عند الاستلام مع حق فتح الطرد والمعاينة</span>
            </li>
            <li className="flex items-center gap-1.5">
              <RefreshCw className="w-4 h-4 text-[#b8860b] shrink-0" />
              <span>إمكانية استبدال المقاس خلال 48 ساعة</span>
            </li>
            <li className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#b8860b] shrink-0" />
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
              className="h-9 px-4 rounded-full bg-[#15803d] hover:bg-[#166534] text-white font-extrabold inline-flex items-center gap-1.5 transition btn-press"
            >
              <MessageCircle className="w-4 h-4" />
              <span>واتساب</span>
            </a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-4 rounded-full border border-[#6b1d45]/25 text-[#6b1d45] hover:bg-[#f5e6ee] font-extrabold inline-flex items-center gap-1.5 transition btn-press"
            >
              <InstagramIcon className="w-4 h-4" />
              <span dir="ltr">@je_laba</span>
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-[#6b1d45]/10 bg-[#f8f5f7] py-3 px-4 text-center text-[11px] text-[#6c5a65]">
        © {new Date().getFullYear()} دار الجلابة — برج بوعريريج. جميع الحقوق محفوظة.
      </div>
    </footer>
  )
}
