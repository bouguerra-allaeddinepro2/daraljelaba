import { Banknote, Eye, RefreshCw } from 'lucide-react'

export default function TrustStrip({ compact = false }) {
  const items = [
    {
      Icon: Banknote,
      title: 'الدفع عند الاستلام',
      desc: 'لا تدفعي شيئاً مسبقاً — ادفعي عند استلام الجلابة',
    },
    {
      Icon: Eye,
      title: 'حق المعاينة والفتح',
      desc: 'تأكدي من القماش والمقاس قبل الدفع للمندوب',
    },
    {
      Icon: RefreshCw,
      title: 'استبدال سهل ومضمون',
      desc: 'محل فعلي في برج بوعريريج وخدمة ما بعد البيع',
    },
  ]

  if (compact) {
    return (
      <div className="grid grid-cols-3 gap-2">
        {items.map(({ Icon, title }) => (
          <div
            key={title}
            className="card-luxury px-2.5 py-2.5 flex flex-col items-center text-center gap-1"
          >
            <Icon className="w-4 h-4 text-[#b8860b]" />
            <span className="text-[10px] sm:text-xs font-extrabold text-[#6b1d45] leading-tight">
              {title}
            </span>
          </div>
        ))}
      </div>
    )
  }

  return (
    <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {items.map(({ Icon, title, desc }) => (
        <div key={title} className="card-luxury p-4 flex items-start gap-3">
          <div className="w-10 h-10 shrink-0 rounded-2xl bg-[#f5e6ee] text-[#6b1d45] flex items-center justify-center">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-extrabold text-[#6b1d45]">{title}</div>
            <div className="text-xs text-[#6c5a65] mt-0.5 leading-relaxed">{desc}</div>
          </div>
        </div>
      ))}
    </section>
  )
}
