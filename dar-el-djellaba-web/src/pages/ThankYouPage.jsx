import { Link, useLocation } from '../lib/router'
import { CheckCircle2, MessageCircle, ArrowRight } from 'lucide-react'
import { buildWhatsAppUrl, formatDZD } from '../lib/format'

export default function ThankYouPage() {
  const { state } = useLocation()
  const order = state?.order

  const whatsappMsg = order
    ? `السلام عليكم دار الجلابة، أرسلت طلبية من الموقع:\nرقم الطلب: ${order.orderId}\nالموديل: #${order.modelRef} - ${order.modelName}\nالمقاس: ${order.size || '-'}${order.color ? ` | اللون: ${order.color}` : ''}\nالولاية: ${order.wilayaCode} ${order.wilayaName}\nالتوصيل: ${order.deliveryType === 'stopdesk' ? 'مكتب Stop Desk' : 'للمنزل'}\nالمجموع COD: ${order.codTotal} DA\nالاسم: ${order.customerName}\nالهاتف: ${order.phone}`
    : 'السلام عليكم دار الجلابة، أرسلت طلبية من الموقع وأود تأكيدها.'

  return (
    <div className="max-w-lg mx-auto px-4 py-10">
      <div className="card-luxury p-6 sm:p-8 text-center space-y-5 border-[#15803d]/25">
        <div className="w-16 h-16 rounded-full bg-[#dcfce7] text-[#15803d] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl font-extrabold text-[#6b1d45]">تم استلام طلبيتك بنجاح!</h1>
          <p className="text-xs sm:text-sm text-[#6c5a65] leading-relaxed">
            راح نراسلوك قريباً عبر الهاتف أو الواتساب لتأكيد طلبيتك قبل الشحن، ولا تقدري{' '}
            <strong className="text-[#15803d]">تأكدي الطلبية من واتساب مباشرة</strong> الآن.
          </p>
        </div>

        {order && (
          <div className="rounded-2xl bg-[#f8f5f7] p-4 text-right space-y-2 text-xs border border-[#6b1d45]/10">
            <div className="flex items-center justify-between">
              <span className="text-[#6c5a65]">رقم الطلب:</span>
              <span className="font-extrabold text-[#6b1d45]" dir="ltr">
                {order.orderId}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#6c5a65]">الموديل:</span>
              <span className="font-extrabold text-[#24171f] truncate">
                #{order.modelRef} — {order.modelName}
              </span>
            </div>
            {order.size && (
              <div className="flex items-center justify-between">
                <span className="text-[#6c5a65]">المقاس / اللون:</span>
                <span className="font-bold text-[#24171f]">
                  {order.size} {order.color ? `• ${order.color}` : ''}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-[#6c5a65]">الولاية والتوصيل:</span>
              <span className="font-bold text-[#24171f]">
                {order.wilayaCode} {order.wilayaName} ({order.deliveryType === 'stopdesk' ? 'Stop Desk' : 'منزل'})
              </span>
            </div>
            <div className="pt-2 border-t border-[#6b1d45]/10 flex items-center justify-between text-sm">
              <span className="font-extrabold text-[#6b1d45]">المجموع عند الاستلام:</span>
              <span className="font-extrabold text-[#6b1d45] tabular-nums" dir="ltr">
                {formatDZD(order.codTotal)}
              </span>
            </div>
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          <a
            href={buildWhatsAppUrl(whatsappMsg)}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-12 rounded-2xl bg-[#15803d] hover:bg-[#166534] text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow btn-press"
          >
            <MessageCircle className="w-5 h-5" />
            <span>أكّدي الطلبية من واتساب مباشرة</span>
          </a>

          <Link
            to="/"
            className="w-full h-11 rounded-2xl bg-[#f5e6ee] text-[#6b1d45] text-xs font-extrabold flex items-center justify-center gap-1.5 btn-press"
          >
            <ArrowRight className="w-4 h-4" />
            <span>تصفّح المزيد من الجلابات</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
