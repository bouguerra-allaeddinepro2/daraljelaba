import { Link } from '../lib/router'
import { MapPin, ShieldCheck, MessageCircle } from 'lucide-react'
import { buildWhatsAppUrl } from '../lib/format'

export default function Footer() {
  return (
    <footer className="mt-12 bg-[#24171f] text-white/85 border-t border-[#b8860b]/25">
      <div className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
        <div className="space-y-2">
          <div className="text-base font-extrabold text-[#fbbf24]">دار الجلابة — Dar El Djellaba</div>
          <p className="text-white/70 leading-relaxed">
            متجر متخصص في أرقى الجلابات النسائية العصرية والتقليدية في برج بوعريريج مع خدمة التوصيل السريع لـ 58 ولاية.
          </p>
        </div>

        <div className="space-y-2">
          <div className="text-sm font-extrabold text-white">الضمان والثقة</div>
          <ul className="space-y-1.5 text-white/75">
            <li className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#fbbf24] shrink-0" />
              <span>الدفع عند الاستلام مع حق فتح الطرد والمعاينة</span>
            </li>
            <li className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#fbbf24] shrink-0" />
              <span>محل فعلي في ولاية برج بوعريريج</span>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <div className="text-sm font-extrabold text-white">تواصلي معنا</div>
          <a
            href={buildWhatsAppUrl('السلام عليكم، لدي استفسار بخصوص طلبية')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#15803d] text-white font-extrabold btn-press"
          >
            <MessageCircle className="w-4 h-4" />
            <span>خدمة الزبائن عبر واتساب</span>
          </a>
          <div className="pt-1">
            <Link to="/admin-media" className="text-[11px] text-white/45 hover:text-white/80 underline">
              إدارة صور المنتجات
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-3 px-4 text-center text-[11px] text-white/50">
        © {new Date().getFullYear()} دار الجلابة — برج بوعريريج. جميع الحقوق محفوظة.
      </div>
    </footer>
  )
}
