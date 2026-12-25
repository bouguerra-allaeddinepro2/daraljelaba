import { MapPin, ShieldCheck, MessageCircle, RefreshCw, Truck } from 'lucide-react'
import { buildWhatsAppUrl } from '../lib/format'
import InstagramIcon from './InstagramIcon'

const INSTAGRAM_URL = 'https://www.instagram.com/je_laba?gwpx=aThpbTY4NDU3b3li'

export default function Footer() {
  return (
    <footer className="mt-12 bg-[var(--color-brand-dark)] text-[#FAF7F2]">
      <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-1 sm:grid-cols-3 gap-8 text-sm">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <img
              src="/icon.png"
              alt="شعار دار الجلابة"
              className="w-11 h-11 rounded-full object-cover border border-[#E5C98B]/50 shrink-0"
            />
            <div>
              <div className="font-display text-2xl font-bold text-white leading-none">
                دار الجلابة
              </div>
              <div className="text-xs font-medium text-[#E5C98B] mt-1" dir="ltr">
                Dar El Djellaba — BBA 34000
              </div>
            </div>
          </div>
          <p className="text-[#E9DFDA] text-xs sm:text-sm leading-relaxed">
            أكثر من 30 سنة خبرة في الخياطة والتفصيل الجزائري: النايلي، الشاوي، الوهراني وكتان مغسول ما يشربش. المحل تاعنا في برج بوعريريج والتوصيل لكامل الولايات مع Anderson.
          </p>
        </div>

        <div className="space-y-3">
          <div className="text-sm font-bold text-[#E5C98B]">الضمان والتوصيل</div>
          <ul className="space-y-2 text-[#F3ECE8] text-xs sm:text-sm">
            <li className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#E5C98B] shrink-0" />
              <span>ربط مباشر مع شركة Anderson (stop desk وللدار)</span>
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#E5C98B] shrink-0" />
              <span>تفتحي الكولي وتشوفي سلعتك قبل ما تخلصي</span>
            </li>
            <li className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-[#E5C98B] shrink-0" />
              <span>تبديل المقاس خلال 48 ساعة بكل سهولة</span>
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#E5C98B] shrink-0" />
              <span>محل معروف في برج بوعريريج 34000</span>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <div className="text-sm font-bold text-[#E5C98B]">تواصلي معانا</div>
          <p className="text-xs sm:text-sm text-[#E9DFDA] leading-relaxed">
            عندك سؤال على مقاس ولا لون ولا كوموند؟ ابعثيلنا في الواتساب ولا الإنستغرام ونردولك بسرعة.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <a
              href={buildWhatsAppUrl('السلام عليكم دار الجلابة، عندي استفسار بخصوص كوموند')}
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 px-4 rounded-full bg-[var(--color-success)] hover:bg-[#0F5534] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 btn-press"
            >
              <MessageCircle className="w-4 h-4" />
              <span>واتساب</span>
            </a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 px-4 rounded-full border border-[#E5C98B]/45 text-white hover:bg-white/10 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 btn-press"
            >
              <InstagramIcon className="w-4 h-4" />
              <span dir="ltr">@je_laba</span>
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 bg-[#2C0918] py-3.5 px-4 text-center text-xs text-[#D9CBC5]">
        © {new Date().getFullYear()} دار الجلابة — برج بوعريريج. كامل الحقوق محفوظة.
      </div>
    </footer>
  )
}
