import { Link } from '../lib/router'
import { MessageCircle, MapPin } from 'lucide-react'
import { buildWhatsAppUrl } from '../lib/format'

export default function Header() {
  return (
    <header className="sticky top-0 z-40 bg-[#6b1d45] text-white shadow-md border-b border-[#b8860b]/30">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 shrink-0 rounded-2xl bg-[#b8860b] text-white flex items-center justify-center font-extrabold text-sm shadow-inner border border-[#fef3c7]/35">
            دار
          </div>
          <div className="min-w-0">
            <div className="text-base font-extrabold leading-tight truncate">دار الجلابة</div>
            <div className="text-[10px] text-[#fef3c7]/85 font-semibold flex items-center gap-1">
              <MapPin className="w-3 h-3 shrink-0" />
              <span>برج بوعريريج • توصيل 58 ولاية</span>
            </div>
          </div>
        </Link>

        <a
          href={buildWhatsAppUrl('السلام عليكم، أود الاستفسار عن جلابات دار الجلابة')}
          target="_blank"
          rel="noopener noreferrer"
          className="h-9 px-3.5 shrink-0 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm btn-press"
        >
          <MessageCircle className="w-4 h-4" />
          <span>واتساب</span>
        </a>
      </div>
    </header>
  )
}
