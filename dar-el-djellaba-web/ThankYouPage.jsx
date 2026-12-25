import { Link, useLocation } from '../lib/router'
import { CheckCircle2, MessageCircle, ArrowRight, PhoneCall } from 'lucide-react'
import { buildWhatsAppUrl, formatDZD } from '../lib/format'

export default function ThankYouPage() {
  const { state } = useLocation()
  const order = state?.order

  const whatsappMsg = order
    ? `السلام عليكم دار الجلابة، درت كوموند في الموقع:\nرقم الطلب: ${order.orderId}\nالموديل: #${order.modelRef} - ${order.modelName}\nالقياس: ${order.size || '-'}${order.color ? ` | اللون: ${order.color}` : ''}\nالولاية: ${order.wilayaCode} ${order.wilayaName}\nالبلدية: ${order.commune || '-'}\nالتوصيل: ${order.deliveryType === 'stopdesk' ? 'مكتب Anderson (Stop Desk)' : 'للدار'}\nالمجموع COD: ${order.codTotal} DZD\nالاسم: ${order.customerName}\nالهاتف: ${order.phone}`
    : 'السلام عليكم دار الجلابة، درت كوموند في الموقع وحبيت نأكدها.'

  return (
    <div className="max-w-lg mx-auto px-4 py-10">
      <div className="card-luxury p-6 sm:p-8 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-[var(--color-success-soft)] text-[var(--color-success)] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-3xl font-bold text-[var(--color-brand)]">
            يعطيك الصحة، وصلتنا الكوموند تاعك
          </h1>
          <p className="text-xs sm:text-sm text-[var(--color-muted)] leading-relaxed">
            راح نعيطولك من المحل كي تجهز الكوموند باش نأكدوها قبل ما نبعثوها مع شركة <strong>Anderson</strong>.
          </p>
        </div>

        {order && (
          <div className="rounded-2xl bg-[var(--color-surface-warm)] p-4 text-right space-y-2.5 text-xs sm:text-sm border border-[var(--color-line)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--color-muted)]">رقم الكوموند:</span>
              <span className="font-bold text-[var(--color-brand)] tabular-nums" dir="ltr">
                {order.orderId}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--color-muted)]">الموديل:</span>
              <span className="font-bold text-[var(--color-ink)] truncate">
                #{order.modelRef}، {order.modelName}
              </span>
            </div>
            {order.size && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--color-muted)]">القياس / اللون:</span>
                <span className="font-bold text-[var(--color-ink)]">
                  {order.size} {order.color ? `— ${order.color}` : ''}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--color-muted)]">الولاية والبلدية:</span>
              <span className="font-bold text-[var(--color-ink)]">
                {order.wilayaCode} {order.wilayaName} ({order.commune || '-'})
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--color-muted)]">نوع التوصيل:</span>
              <span className="font-bold text-[var(--color-ink)]">
                {order.deliveryType === 'stopdesk' ? 'مكتب Anderson' : 'للدار'}
              </span>
            </div>
            <div className="pt-2.5 border-t border-[var(--color-line-strong)] flex items-center justify-between text-base">
              <span className="font-extrabold text-[var(--color-brand)]">المجموع كي توصلك:</span>
              <span className="font-extrabold text-[var(--color-accent-dark)] tabular-nums" dir="ltr">
                {formatDZD(order.codTotal)}
              </span>
            </div>
          </div>
        )}

        <div className="rounded-xl bg-[var(--color-brand-soft)] px-4 py-3 text-xs text-[var(--color-brand)] font-semibold flex items-center justify-center gap-2">
          <PhoneCall className="w-4 h-4 shrink-0" />
          <span>خلي التيليفون تاعك قريب باش تردي على الليفرور كي يعيطلك.</span>
        </div>

        <div className="space-y-2.5 pt-1">
          <a
            href={buildWhatsAppUrl(whatsappMsg)}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-12 rounded-xl bg-[var(--color-success)] hover:bg-[var(--color-success-dark)] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm btn-press"
          >
            <MessageCircle className="w-5 h-5" />
            <span>أكدي أسرع في واتساب</span>
          </a>

          <Link
            to="/"
            className="w-full h-11 rounded-xl bg-[var(--color-surface-warm)] border border-[var(--color-line-strong)] text-[var(--color-brand)] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 btn-press"
          >
            <ArrowRight className="w-4 h-4" />
            <span>شوفي موديلات أخرى</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
