import { Banknote, Eye, RefreshCw, Truck } from 'lucide-react'

export default function TrustStrip({ compact = false }) {
  const items = [
    {
      Icon: Truck,
      title: 'مربوط مع Anderson',
      desc: 'نرسلو الكولي تاعك لـ stop desk ولا للدار في 58 ولاية',
    },
    {
      Icon: Eye,
      title: 'تفتحي وتشوفي قبل الخلاص',
      desc: 'حق المعاينة مضمون — تأكدي من القماش والمقاس كي يوصلك',
    },
    {
      Icon: Banknote,
      title: 'الدفع عند الاستلام',
      desc: 'ما تخلصي والو مسبقاً، الخلاص كامل كي تكون الجلابة في يدك',
    },
    {
      Icon: RefreshCw,
      title: 'تبديل ساهل خلال 48 ساعة',
      desc: 'محلنا في برج بوعريريج وخدمة ما بعد البيع مضمونة',
    },
  ]

  if (compact) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {items.map(({ Icon, title }) => (
          <div
            key={title}
            className="card-luxury px-3 py-2.5 flex items-center justify-center gap-2 text-center"
          >
            <Icon className="w-4 h-4 text-[var(--color-accent-dark)] shrink-0" />
            <span className="text-xs font-bold text-[var(--color-brand)] leading-tight">
              {title}
            </span>
          </div>
        ))}
      </div>
    )
  }

  return (
    <section
      aria-label="مميزات الشراء من دار الجلابة"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
    >
      {items.map(({ Icon, title, desc }) => (
        <div key={title} className="card-luxury p-4 flex items-start gap-3">
          <div className="w-10 h-10 shrink-0 rounded-xl bg-[var(--color-brand-soft)] text-[var(--color-brand)] flex items-center justify-center">
            <Icon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-[var(--color-ink)] leading-snug">{title}</div>
            <div className="text-xs text-[var(--color-muted)] mt-1 leading-relaxed">{desc}</div>
          </div>
        </div>
      ))}
    </section>
  )
}
