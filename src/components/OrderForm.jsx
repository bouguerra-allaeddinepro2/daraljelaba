import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from '../lib/router'
import {
  Building2,
  Home,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Search,
  ChevronDown,
  MessageCircle,
  X,
} from 'lucide-react'
import { WILAYAS, WILAYA_MAP } from '../data/wilayas'
import COMMUNES_BY_WILAYA from '../data/communes.json'
import COMMUNES_AR from '../data/communesAr.json'
import {
  buildWhatsAppUrl,
  formatDZD,
  isValidDzPhone,
  normalizeArSearch,
  normalizeDzPhone,
  normalizeFrCompact,
  normalizeFrKey,
} from '../lib/format'
import { submitWebOrder } from '../lib/supabase'
import { trackInitiateCheckout, trackPurchase } from '../lib/metaPixel'

const COMMUNES_AR_COMPACT = Object.fromEntries(
  Object.entries(COMMUNES_AR).map(([k, v]) => [normalizeFrCompact(k), v])
)

function lookupCommuneAr(name) {
  if (!name) return ''
  return COMMUNES_AR[normalizeFrKey(name)] || COMMUNES_AR_COMPACT[normalizeFrCompact(name)] || ''
}

const DRAFT_KEY = 'dar_el_djellaba_order_draft_v1'

function readDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function writeDraft(draft) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
  } catch {
    // ignore storage errors
  }
}

function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY)
  } catch {
    // ignore storage errors
  }
}

export default function OrderForm({ product, onTotalChange }) {
  const navigate = useNavigate()
  const sizes = product.sizes?.length ? product.sizes : ['S', 'M', 'L', 'XL', 'XXL']
  const colors = product.colors || []

  const initialDraft = useMemo(() => readDraft(), [])

  const [size, setSize] = useState(sizes[0] || '')
  const [color, setColor] = useState(colors[0] || '')
  const [customerName, setCustomerName] = useState(initialDraft.customerName || '')
  const [phone, setPhone] = useState(initialDraft.phone || '')
  const [phone2, setPhone2] = useState('')
  const [showPhone2, setShowPhone2] = useState(false)
  const [wilayaCode, setWilayaCode] = useState(
    WILAYA_MAP[initialDraft.wilayaCode] ? initialDraft.wilayaCode : '34'
  )
  const [deliveryType, setDeliveryType] = useState('stopdesk')
  const [commune, setCommune] = useState(initialDraft.commune || '')
  const [communeSearch, setCommuneSearch] = useState('')
  const [communeOpen, setCommuneOpen] = useState(false)
  const [liveCommunes, setLiveCommunes] = useState({})
  const [loadingCommunes, setLoadingCommunes] = useState(false)
  const [address, setAddress] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const communeBoxRef = useRef(null)

  const soldOut = Number(product.availableQty) <= 0
  const selectedWilaya = WILAYA_MAP[wilayaCode] || WILAYAS[0]
  const deliveryFee =
    deliveryType === 'stopdesk' ? selectedWilaya.stopdeskFee : selectedWilaya.homeFee
  const returnFee =
    deliveryType === 'stopdesk'
      ? selectedWilaya.returnStopdeskFee
      : selectedWilaya.returnHomeFee
  const totalCod = (Number(product.salePrice) || 0) + deliveryFee

  // Fetch full official communes list from our secure Vercel proxy (/api/communes)
  useEffect(() => {
    const wid = parseInt(wilayaCode, 10)
    if (!wid || wid < 1 || wid > 58) return
    if (liveCommunes[wilayaCode]) return

    const cacheKey = `dd_communes_cache_v1_${wilayaCode}`
    try {
      const raw = localStorage.getItem(cacheKey)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed?.at && Date.now() - parsed.at < 24 * 3600 * 1000 && Array.isArray(parsed.list) && parsed.list.length > 0) {
          setLiveCommunes((prev) => ({ ...prev, [wilayaCode]: parsed.list }))
          return
        }
      }
    } catch {
      // ignore cache errors
    }

    let active = true
    setLoadingCommunes(true)
    fetch(`/api/communes?wilaya_id=${wid}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!active || !payload?.ok || !Array.isArray(payload.communes) || payload.communes.length === 0) {
          return
        }
        const staticAr = Object.fromEntries(
          (COMMUNES_BY_WILAYA[wilayaCode] || []).map((c) => [normalizeFrKey(c.name), c.ar || ''])
        )
        const merged = payload.communes.map((c) => {
          const normKey = normalizeFrKey(c.name)
          return {
            name: c.name,
            ar: c.ar || staticAr[normKey] || lookupCommuneAr(c.name),
            hasStopDesk: Boolean(c.hasStopDesk),
          }
        })
        setLiveCommunes((prev) => ({ ...prev, [wilayaCode]: merged }))
        try {
          localStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), list: merged }))
        } catch {
          // ignore quota errors
        }
      })
      .catch(() => {
        // gracefully keep static fallback list
      })
      .finally(() => {
        if (active) setLoadingCommunes(false)
      })

    return () => {
      active = false
    }
  }, [wilayaCode, liveCommunes])

  // Always show ALL communes of the selected wilaya, with Stop Desk offices sorted first
  const availableCommunes = useMemo(() => {
    const list = liveCommunes[wilayaCode] || COMMUNES_BY_WILAYA[wilayaCode] || []
    return list
      .map((c) => ({
        ...c,
        ar: c.ar || lookupCommuneAr(c.name),
      }))
      .sort((a, b) => Number(Boolean(b.hasStopDesk)) - Number(Boolean(a.hasStopDesk)))
  }, [wilayaCode, liveCommunes])

  const filteredCommunes = useMemo(() => {
    const raw = communeSearch.trim()
    if (!raw) return availableCommunes
    const qFr = normalizeFrKey(raw)
    const qCompact = normalizeFrCompact(raw)
    const qAr = normalizeArSearch(raw)
    return availableCommunes.filter(
      (c) =>
        (qFr && normalizeFrKey(c.name).includes(qFr)) ||
        (qCompact && normalizeFrCompact(c.name).includes(qCompact)) ||
        (qAr && c.ar && normalizeArSearch(c.ar).includes(qAr))
    )
  }, [availableCommunes, communeSearch])

  const selectedCommuneObj = useMemo(() => {
    const found = availableCommunes.find((c) => c.name === commune)
    if (found) return found
    if (commune) return { name: commune, ar: commune, hasStopDesk: false, isCustom: true }
    return null
  }, [availableCommunes, commune])

  // Clear commune only if wilaya changes explicitly via handleSelectWilaya
  useEffect(() => {
    if (!commune) return
    const existsInWilaya = availableCommunes.some((c) => c.name === commune)
    if (!existsInWilaya && selectedCommuneObj && !selectedCommuneObj.isCustom) {
      setCommune('')
    }
  }, [wilayaCode, availableCommunes, commune, selectedCommuneObj])

  // Notify parent page of live COD total (for mobile Sticky CTA)
  useEffect(() => {
    onTotalChange?.(totalCod)
  }, [totalCod, onTotalChange])

  // Save draft in localStorage
  useEffect(() => {
    writeDraft({
      customerName,
      phone,
      wilayaCode,
      commune,
    })
  }, [customerName, phone, wilayaCode, commune])

  // Close searchable dropdown on outside click
  useEffect(() => {
    if (!communeOpen) return
    const onDocClick = (e) => {
      if (communeBoxRef.current && !communeBoxRef.current.contains(e.target)) {
        setCommuneOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [communeOpen])

  const handleStartInteraction = () => {
    trackInitiateCheckout(product)
  }

  const handleSelectWilaya = (code) => {
    setWilayaCode(code)
    setCommuneSearch('')
    setCommune('')
  }

  const handleSelectDelivery = (nextType) => {
    setDeliveryType(nextType)
    setCommuneSearch('')
  }

  const restockWhatsAppUrl = buildWhatsAppUrl(
    `السلام عليكم دار الجلابة، أعلميني من فضلك عندما يتوفر الموديل:\n${product.name}\nالرقم المرجعي: #${product.ref}`
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setErrorMsg('')

    if (soldOut) {
      setErrorMsg('عذراً، نفذت كمية هذا الموديل حالياً.')
      return
    }
    if (customerName.trim().length < 2) {
      setErrorMsg('يرجى كتابة الاسم الكامل.')
      document.getElementById('field-customer-name')?.focus()
      return
    }
    const cleanPhone = normalizeDzPhone(phone)
    if (!isValidDzPhone(cleanPhone)) {
      setErrorMsg('أدخلي رقم هاتف جزائري صحيح يبدأ بـ 05 أو 06 أو 07 (10 أرقام).')
      document.getElementById('field-phone')?.focus()
      return
    }
    if (!commune) {
      setErrorMsg('يرجى اختيار البلدية من القائمة.')
      setCommuneOpen(true)
      return
    }

    setSubmitting(true)
    try {
      const result = await submitWebOrder({
        customerName: customerName.trim(),
        phone: cleanPhone,
        phone2: showPhone2 ? normalizeDzPhone(phone2) : '',
        wilayaCode: selectedWilaya.code,
        wilayaName: selectedWilaya.name,
        commune, // التسمية الفرنسية الرسمية لـ EcoTrack / Anderson
        address: deliveryType === 'home' ? (address.trim() || commune) : '',
        modelRef: product.ref,
        modelName: product.name,
        size,
        color,
        deliveryType,
        salePrice: Number(product.salePrice) || 0,
        deliveryFee,
        returnFee,
      })

      clearDraft()

      trackPurchase({
        orderId: result.orderId,
        modelRef: product.ref,
        modelName: product.name,
        value: result.codTotal || totalCod,
      })

      navigate('/thank-you', {
        state: {
          order: {
            ...result,
            customerName: customerName.trim(),
            phone: cleanPhone,
            size,
            color,
            commune,
          },
        },
      })
    } catch (err) {
      setErrorMsg(err?.message || 'حدث خطأ أثناء إرسال الطلبية، يرجى المحاولة مجدداً.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      id="cod-order-form"
      onSubmit={handleSubmit}
      onFocus={handleStartInteraction}
      className="card-luxury p-4 sm:p-5 space-y-3.5 border-[#b8860b]/35"
    >
      <div className="flex items-center justify-between border-b border-[#6b1d45]/10 pb-2.5">
        <div>
          <h2 className="text-base font-extrabold text-[#6b1d45]">اطلبي الآن — الدفع عند الاستلام</h2>
          <p className="text-[11px] text-[#6c5a65]">املئي البيانات في أقل من 20 ثانية</p>
        </div>
        <ShieldCheck className="w-6 h-6 text-[#b8860b] shrink-0" />
      </div>

      {/* Size selector */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-[#24171f]">المقاس</span>
          <button
            type="button"
            onClick={() =>
              document
                .getElementById('size-guide-section')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            className="text-[11px] font-bold text-[#6b1d45] hover:text-[#b8860b] underline underline-offset-2 transition"
          >
            دليل المقاسات ↓
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {sizes.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSize(s)}
              className={`min-w-[46px] h-10 px-3 rounded-xl text-xs font-extrabold border transition btn-press ${
                size === s
                  ? 'bg-[#6b1d45] text-white border-[#6b1d45]'
                  : 'bg-[#f8f5f7] text-[#24171f] border-[#6b1d45]/15'
              }`}
              dir="ltr"
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Optional Color selector */}
      {colors.length > 0 && (
        <div className="space-y-1.5">
          <span className="text-xs font-extrabold text-[#24171f]">اللون</span>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`h-9 px-3 rounded-xl text-xs font-bold border transition btn-press ${
                  color === c
                    ? 'bg-[#b8860b] text-white border-[#b8860b]'
                    : 'bg-[#f8f5f7] text-[#24171f] border-[#6b1d45]/15'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Name & Phone (compact & comfortable for mobile) */}
      <div className="space-y-2.5">
        <label className="block">
          <span className="text-xs font-bold text-[#6c5a65]">الاسم الكامل *</span>
          <input
            id="field-customer-name"
            required
            autoComplete="name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="مثال: سارة بن محمد"
            className="w-full h-11 mt-1 px-3.5 rounded-xl bg-[#f8f5f7] border border-[#6b1d45]/15 text-sm font-bold focus:outline-none focus:border-[#6b1d45]"
          />
        </label>

        <label className="block">
          <span className="text-xs font-bold text-[#6c5a65]">رقم الهاتف (05 / 06 / 07) *</span>
          <input
            id="field-phone"
            required
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0550123456"
            className="w-full h-11 mt-1 px-3.5 rounded-xl bg-[#f8f5f7] border border-[#6b1d45]/15 text-sm font-extrabold focus:outline-none focus:border-[#6b1d45]"
            dir="ltr"
          />
        </label>

        {!showPhone2 ? (
          <button
            type="button"
            onClick={() => setShowPhone2(true)}
            className="text-xs font-bold text-[#6b1d45] hover:underline px-0.5"
          >
            + إضافة رقم هاتف ثانٍ (اختياري)
          </button>
        ) : (
          <label className="block">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#6c5a65]">هاتف ثانٍ (اختياري)</span>
              <button
                type="button"
                onClick={() => {
                  setShowPhone2(false)
                  setPhone2('')
                }}
                className="text-[11px] font-bold text-[#be123c]"
              >
                إخفاء
              </button>
            </div>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone2}
              onChange={(e) => setPhone2(e.target.value)}
              placeholder="0661..."
              className="w-full h-11 mt-1 px-3.5 rounded-xl bg-[#f8f5f7] border border-[#6b1d45]/15 text-sm font-bold focus:outline-none focus:border-[#6b1d45]"
              dir="ltr"
            />
          </label>
        )}
      </div>

      {/* Wilaya & Delivery Type */}
      <label className="block">
        <span className="text-xs font-bold text-[#6c5a65]">الولاية (58 ولاية) *</span>
        <select
          id="field-wilaya"
          value={wilayaCode}
          onChange={(e) => handleSelectWilaya(e.target.value)}
          className="w-full h-11 mt-1 px-3 rounded-xl bg-[#f8f5f7] border border-[#6b1d45]/15 text-sm font-bold focus:outline-none focus:border-[#6b1d45]"
        >
          {WILAYAS.map((w) => (
            <option key={w.code} value={w.code}>
              {w.code} — {w.name}
            </option>
          ))}
        </select>
      </label>

      {!selectedWilaya.andersonSupported && (
        <div className="p-2.5 rounded-xl bg-[#fef3c7] text-[#926800] text-[11px] font-bold">
          ملاحظة: سعر التوصيل لولاية {selectedWilaya.name} تقديري وسيؤكده معك فريقنا هاتفياً قبل الإرسال.
        </div>
      )}

      {/* Delivery Type Cards */}
      <div className="space-y-1.5">
        <span className="text-xs font-extrabold text-[#24171f]">طريقة التوصيل</span>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => handleSelectDelivery('stopdesk')}
            className={`p-3 rounded-2xl border text-right transition btn-press ${
              deliveryType === 'stopdesk'
                ? 'bg-[#f5e6ee] border-[#6b1d45] text-[#6b1d45]'
                : 'bg-[#f8f5f7] border-transparent text-[#6c5a65]'
            }`}
          >
            <div className="flex items-center justify-between">
              <Building2 className="w-4 h-4" />
              <span className="text-xs font-extrabold tabular-nums">
                {formatDZD(selectedWilaya.stopdeskFee)}
              </span>
            </div>
            <div className="text-xs font-extrabold mt-1">مكتب (Stop Desk)</div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectDelivery('home')}
            className={`p-3 rounded-2xl border text-right transition btn-press ${
              deliveryType === 'home'
                ? 'bg-[#f5e6ee] border-[#6b1d45] text-[#6b1d45]'
                : 'bg-[#f8f5f7] border-transparent text-[#6c5a65]'
            }`}
          >
            <div className="flex items-center justify-between">
              <Home className="w-4 h-4" />
              <span className="text-xs font-extrabold tabular-nums">
                {formatDZD(selectedWilaya.homeFee)}
              </span>
            </div>
            <div className="text-xs font-extrabold mt-1">توصيل للمنزل</div>
          </button>
        </div>
      </div>

      {/* Searchable Commune Dropdown (Anderson / EcoTrack official French names) */}
      <div className="relative" ref={communeBoxRef}>
        <span className="text-xs font-bold text-[#6c5a65] block">
          البلدية *
          <span className="text-[10px] text-[#b8860b] font-bold mr-1.5">
            (★ مكتب توصيل Stop Desk)
          </span>
        </span>
        <button
          id="field-commune"
          type="button"
          onClick={() => {
            setCommuneOpen((v) => {
              const next = !v
              if (next) {
                setTimeout(() => {
                  communeBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                }, 60)
              }
              return next
            })
          }}
          className="w-full h-11 mt-1 px-3.5 rounded-xl bg-[#f8f5f7] border border-[#6b1d45]/15 text-sm font-bold flex items-center justify-between gap-2 text-right focus:outline-none focus:border-[#6b1d45]"
        >
          <span className={selectedCommuneObj ? 'text-[#24171f] truncate' : 'text-[#8e7d87] font-normal'}>
            {selectedCommuneObj
              ? `${selectedCommuneObj.hasStopDesk ? '★ ' : ''}${selectedCommuneObj.ar ? `${selectedCommuneObj.ar} — ` : ''}${selectedCommuneObj.name}${selectedCommuneObj.hasStopDesk ? ' (مكتب توصيل)' : ''}`
              : loadingCommunes
              ? 'جاري تحميل كل البلديات...'
              : 'اختاري البلدية...'}
          </span>
          <ChevronDown className={`w-4 h-4 text-[#6c5a65] shrink-0 transition ${communeOpen ? 'rotate-180' : ''}`} />
        </button>

        {communeOpen && (
          <div className="absolute z-20 mt-1.5 w-full rounded-2xl bg-white border border-[#6b1d45]/20 shadow-xl overflow-hidden">
            <div className="p-2 border-b border-[#6b1d45]/10 bg-[#fcfafc] relative">
              <Search className="w-4 h-4 text-[#6c5a65] absolute right-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={communeSearch}
                onChange={(e) => setCommuneSearch(e.target.value)}
                placeholder="ابحثي بالعربية أو الفرنسية..."
                className="w-full h-9 pr-8 pl-7 rounded-xl bg-white border border-[#6b1d45]/15 text-xs font-bold focus:outline-none focus:border-[#6b1d45]"
              />
              {communeSearch && (
                <button
                  type="button"
                  onClick={() => setCommuneSearch('')}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6c5a65]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="max-h-56 overflow-y-auto divide-y divide-[#6b1d45]/6">
              {filteredCommunes.length === 0 ? (
                <div className="p-3 text-center space-y-2">
                  <div className="text-xs text-[#6c5a65]">
                    هذه البلدية غير موجودة في القائمة المختصرة
                  </div>
                  {communeSearch.trim().length >= 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCommune(communeSearch.trim())
                        setCommuneOpen(false)
                        setCommuneSearch('')
                      }}
                      className="w-full h-9 px-3 rounded-xl bg-[#6b1d45] text-white text-xs font-extrabold btn-press"
                    >
                      + استخدام: {communeSearch.trim()}
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {filteredCommunes.map((c) => {
                    const active = c.name === commune
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => {
                          setCommune(c.name)
                          setCommuneOpen(false)
                          setCommuneSearch('')
                        }}
                        className={`w-full px-3.5 py-2.5 flex flex-col items-start gap-0.5 text-right text-xs transition ${
                          active ? 'bg-[#f5e6ee] text-[#6b1d45] font-extrabold' : 'hover:bg-[#f8f5f7] text-[#24171f] font-bold'
                        }`}
                      >
                        <span className="flex items-center flex-wrap gap-1 w-full">
                          {c.hasStopDesk && (
                            <span className="text-[#b8860b] font-extrabold shrink-0">★</span>
                          )}
                          <span className="text-[13px] leading-snug">{c.ar || c.name}</span>
                          {c.hasStopDesk && (
                            <span className="text-[10px] text-[#6b1d45] font-bold bg-[#f5e6ee] px-1.5 py-0.5 rounded-md shrink-0">
                              مكتب توصيل
                            </span>
                          )}
                        </span>
                        {c.ar && (
                          <span className="text-[10px] text-[#6c5a65] font-normal" dir="ltr">
                            {c.name}
                          </span>
                        )}
                      </button>
                    )
                  })}
                  {communeSearch.trim().length >= 2 &&
                    !filteredCommunes.some(
                      (c) =>
                        c.name.toLowerCase() === communeSearch.trim().toLowerCase() ||
                        c.ar === communeSearch.trim()
                    ) && (
                      <button
                        type="button"
                        onClick={() => {
                          setCommune(communeSearch.trim())
                          setCommuneOpen(false)
                          setCommuneSearch('')
                        }}
                        className="w-full px-3.5 py-2.5 text-right text-xs font-extrabold text-[#6b1d45] bg-[#fcfafc] hover:bg-[#f5e6ee]"
                      >
                        + استخدام اسم آخر: {communeSearch.trim()}
                      </button>
                    )}
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {deliveryType === 'home' && (
        <label className="block">
          <span className="text-xs font-bold text-[#6c5a65]">الحي / العنوان (اختياري)</span>
          <input
            id="field-address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="الحي أو نقطة دالة قريبة (اختياري)"
            className="w-full h-11 mt-1 px-3.5 rounded-xl bg-[#f8f5f7] border border-[#6b1d45]/15 text-sm font-bold focus:outline-none focus:border-[#6b1d45]"
          />
        </label>
      )}

      {/* Live COD Total Summary */}
      <div className="rounded-2xl bg-[#f8f5f7] p-3.5 space-y-1.5 text-xs border border-[#6b1d45]/10">
        <div className="flex items-center justify-between text-[#6c5a65]">
          <span>سعر الجلابة</span>
          <span className="font-bold text-[#24171f] tabular-nums">{formatDZD(product.salePrice)}</span>
        </div>
        <div className="flex items-center justify-between text-[#6c5a65]">
          <span>التوصيل ({selectedWilaya.name})</span>
          <span className="font-bold text-[#24171f] tabular-nums">{formatDZD(deliveryFee)}</span>
        </div>
        <div className="pt-1.5 border-t border-[#6b1d45]/12 flex items-center justify-between text-sm">
          <span className="font-extrabold text-[#6b1d45]">المجموع عند الاستلام</span>
          <span className="text-base font-extrabold text-[#b8860b] tabular-nums">
            {formatDZD(totalCod)}
          </span>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-[#ffe4e6] text-[#be123c] text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {soldOut ? (
        <a
          href={restockWhatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full h-13 rounded-2xl bg-[#15803d] hover:bg-[#166534] text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-md btn-press"
        >
          <MessageCircle className="w-5 h-5" />
          <span>أعلميني عند التوفر عبر واتساب</span>
        </a>
      ) : (
        <button
          type="submit"
          disabled={submitting}
          className="w-full h-13 rounded-2xl bg-[#b8860b] hover:bg-[#9f7308] text-white text-base font-extrabold flex items-center justify-center gap-2 shadow-md disabled:opacity-60 btn-press"
        >
          {submitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>جاري تسجيل طلبيتك...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-5 h-5" />
              <span>تأكيد الطلب الآن ({formatDZD(totalCod)})</span>
            </>
          )}
        </button>
      )}
    </form>
  )
}
