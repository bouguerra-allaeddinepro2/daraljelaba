import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from '../lib/router'
import {
  User,
  Phone,
  AlertCircle,
  Loader2,
  Search,
  ChevronDown,
  MessageCircle,
  ArrowLeft,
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
  const fallbackNames = useMemo(() => {
    const full = String(initialDraft.customerName || '').trim()
    if (!full) return { first: '', last: '' }
    const parts = full.split(/\s+/)
    return { first: parts[0] || '', last: parts.slice(1).join(' ') }
  }, [initialDraft.customerName])

  const [firstName, setFirstName] = useState(initialDraft.firstName || fallbackNames.first)
  const [lastName, setLastName] = useState(initialDraft.lastName || fallbackNames.last)
  const [size, setSize] = useState(sizes[0] || '')
  const [color, setColor] = useState(colors[0] || '')
  const [phone, setPhone] = useState(initialDraft.phone || '')
  const [phone2, setPhone2] = useState(initialDraft.phone2 || '')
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
    if (commune) return { name: commune, ar: lookupCommuneAr(commune) || commune, hasStopDesk: false, isCustom: true }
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
      firstName,
      lastName,
      customerName: `${firstName} ${lastName}`.trim(),
      phone,
      phone2,
      wilayaCode,
      commune,
    })
  }, [firstName, lastName, phone, phone2, wilayaCode, commune])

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
    if (firstName.trim().length < 2) {
      setErrorMsg('يرجى كتابة الاسم الشخصي.')
      document.getElementById('field-first-name')?.focus()
      return
    }
    if (lastName.trim().length < 2) {
      setErrorMsg('يرجى كتابة اللقب.')
      document.getElementById('field-last-name')?.focus()
      return
    }
    if (!size) {
      setErrorMsg('يرجى اختيار المقاس.')
      return
    }
    const cleanPhone = normalizeDzPhone(phone)
    if (!isValidDzPhone(cleanPhone)) {
      setErrorMsg('أدخلي رقم هاتف جزائري صحيح يبدأ بـ 05 أو 06 أو 07 (10 أرقام).')
      document.getElementById('field-phone')?.focus()
      return
    }
    const cleanPhone2 = phone2.trim() ? normalizeDzPhone(phone2) : ''
    if (!commune) {
      setErrorMsg('يرجى اختيار البلدية من القائمة.')
      setCommuneOpen(true)
      return
    }

    const fullCustomerName = `${firstName.trim()} ${lastName.trim()}`.trim()

    setSubmitting(true)
    try {
      const result = await submitWebOrder({
        customerName: fullCustomerName,
        phone: cleanPhone,
        phone2: cleanPhone2,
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
            customerName: fullCustomerName,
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
      className="bg-white rounded-2xl border border-[#6b1d45]/25 shadow-sm p-4 sm:p-5 space-y-4"
    >
      {/* Centered Form Title */}
      <h2 className="text-xl font-extrabold text-[#6b1d45] text-center pt-0.5 pb-1">
        استمارة الطلب
      </h2>

      {/* First Name */}
      <label className="block">
        <span className="text-sm font-extrabold text-[#6b1d45] block mb-1.5">
          الاسم الشخصي <span className="text-[#dc2626]">*</span>
        </span>
        <div className="flex items-stretch h-12 rounded-xl border border-[#d4d4d4] bg-white overflow-hidden focus-within:border-[#6b1d45] focus-within:ring-2 focus-within:ring-[#6b1d45]/15 transition">
          <span className="w-11 shrink-0 bg-[#eeeeee] border-l border-[#d4d4d4] flex items-center justify-center text-[#24171f]">
            <User className="w-4 h-4 fill-current" />
          </span>
          <input
            id="field-first-name"
            required
            autoComplete="given-name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="مثال: سارة"
            className="flex-1 min-w-0 px-3.5 text-sm font-bold text-[#24171f] bg-white focus:outline-none"
          />
        </div>
      </label>

      {/* Last Name */}
      <label className="block">
        <span className="text-sm font-extrabold text-[#6b1d45] block mb-1.5">
          اللقب <span className="text-[#dc2626]">*</span>
        </span>
        <div className="flex items-stretch h-12 rounded-xl border border-[#d4d4d4] bg-white overflow-hidden focus-within:border-[#6b1d45] focus-within:ring-2 focus-within:ring-[#6b1d45]/15 transition">
          <span className="w-11 shrink-0 bg-[#eeeeee] border-l border-[#d4d4d4] flex items-center justify-center text-[#24171f]">
            <User className="w-4 h-4 fill-current" />
          </span>
          <input
            id="field-last-name"
            required
            autoComplete="family-name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder="مثال: بن محمد"
            className="flex-1 min-w-0 px-3.5 text-sm font-bold text-[#24171f] bg-white focus:outline-none"
          />
        </div>
      </label>

      {/* Size Selector (fast tap chips matching the clean bronze theme) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-extrabold text-[#6b1d45]">
            اختاري المقاس <span className="text-[#dc2626]">*</span>
          </span>
          <button
            type="button"
            onClick={() =>
              document
                .getElementById('size-guide-section')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            className="text-[11px] font-bold text-[#6b1d45] hover:text-[#6b1d45] underline underline-offset-2 transition"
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
              className={`min-w-[48px] h-10 px-3.5 rounded-xl text-xs font-extrabold border transition btn-press ${
                size === s
                  ? 'bg-[#6b1d45] text-white border-[#6b1d45]'
                  : 'bg-white text-[#24171f] border-[#d4d4d4] hover:border-[#6b1d45]'
              }`}
              dir="ltr"
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Optional Color Selector */}
      {colors.length > 0 && (
        <div className="space-y-1.5">
          <span className="text-sm font-extrabold text-[#6b1d45] block">اللون</span>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`h-9 px-3.5 rounded-xl text-xs font-bold border transition btn-press ${
                  color === c
                    ? 'bg-[#6b1d45] text-white border-[#6b1d45]'
                    : 'bg-white text-[#24171f] border-[#d4d4d4] hover:border-[#6b1d45]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Primary Phone */}
      <label className="block">
        <span className="text-sm font-extrabold text-[#6b1d45] block mb-1.5">
          رقم الهاتف <span className="text-[#dc2626]">*</span>
        </span>
        <div className="flex items-stretch h-12 rounded-xl border border-[#d4d4d4] bg-white overflow-hidden focus-within:border-[#6b1d45] focus-within:ring-2 focus-within:ring-[#6b1d45]/15 transition">
          <span className="w-11 shrink-0 bg-[#eeeeee] border-l border-[#d4d4d4] flex items-center justify-center text-[#24171f]">
            <Phone className="w-4 h-4 fill-current" />
          </span>
          <input
            id="field-phone"
            required
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0550123456"
            dir="ltr"
            className="flex-1 min-w-0 px-3.5 text-sm font-extrabold text-[#24171f] bg-white text-right focus:outline-none"
          />
        </div>
      </label>

      {/* Secondary / Confirmation Phone (visible like the reference screenshot, optional on submit) */}
      <label className="block">
        <span className="text-sm font-extrabold text-[#6b1d45] block mb-1.5">
          رقم هاتف ثاني أو أكدي رقمك الأول
        </span>
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone2}
          onChange={(e) => setPhone2(e.target.value)}
          placeholder="0660... (اختياري)"
          dir="ltr"
          className="w-full h-12 px-3.5 rounded-xl border border-[#d4d4d4] bg-white text-sm font-bold text-[#24171f] text-right focus:outline-none focus:border-[#6b1d45] focus:ring-2 focus:ring-[#6b1d45]/15 transition"
        />
      </label>

      {/* Important Notice */}
      <p className="text-center text-[13px] font-extrabold text-[#24171f] leading-relaxed px-1">
        معلومة مهمة ⚠️ : ليكن في علمكم أنه يتم الاتصال بكم عندما تجهز الطلبية وليس الآن
      </p>

      {/* Wilaya Select */}
      <label className="block">
        <span className="text-sm font-extrabold text-[#6b1d45] block mb-1.5">
          الولاية <span className="text-[#dc2626]">*</span>
        </span>
        <div className="relative">
          <select
            id="field-wilaya"
            value={wilayaCode}
            onChange={(e) => handleSelectWilaya(e.target.value)}
            className="w-full h-12 pl-10 pr-3.5 rounded-xl border border-[#d4d4d4] bg-white text-sm font-bold text-[#24171f] appearance-none focus:outline-none focus:border-[#6b1d45] focus:ring-2 focus:ring-[#6b1d45]/15 transition"
          >
            {WILAYAS.map((w) => (
              <option key={w.code} value={w.code}>
                {w.code}- {w.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#24171f] pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
        </div>
      </label>

      {!selectedWilaya.andersonSupported && (
        <div className="p-2.5 rounded-xl bg-[#fef3c7] text-[#926800] text-[11px] font-bold">
          ملاحظة: سعر التوصيل لولاية {selectedWilaya.name} تقديري وسيؤكده معك فريقنا هاتفياً قبل الإرسال.
        </div>
      )}

      {/* Searchable Commune Dropdown (Arabic display, official French Anderson value) */}
      <div className="relative" ref={communeBoxRef}>
        <span className="text-sm font-extrabold text-[#6b1d45] block mb-1.5">
          البلدية <span className="text-[#dc2626]">*</span>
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
          className="w-full h-12 px-3.5 rounded-xl border border-[#d4d4d4] bg-white text-sm font-bold flex items-center justify-between gap-2 text-right focus:outline-none focus:border-[#6b1d45] focus:ring-2 focus:ring-[#6b1d45]/15 transition"
        >
          <span className={selectedCommuneObj ? 'text-[#24171f] truncate' : 'text-[#8e7d87] font-normal'}>
            {selectedCommuneObj
              ? `${selectedCommuneObj.hasStopDesk ? '★ ' : ''}${selectedCommuneObj.ar || selectedCommuneObj.name}`
              : loadingCommunes
              ? 'جاري تحميل كل البلديات...'
              : 'اختاري البلدية...'}
          </span>
          <ChevronDown className={`w-4 h-4 text-[#24171f] shrink-0 transition ${communeOpen ? 'rotate-180' : ''}`} />
        </button>

        {communeOpen && (
          <div className="absolute z-20 mt-1.5 w-full rounded-2xl bg-white border border-[#6b1d45]/30 shadow-xl overflow-hidden">
            <div className="p-2 border-b border-[#e5e5e5] bg-[#fcfafc] relative">
              <Search className="w-4 h-4 text-[#6c5a65] absolute right-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={communeSearch}
                onChange={(e) => setCommuneSearch(e.target.value)}
                placeholder="ابحثي بالعربية أو الفرنسية..."
                className="w-full h-9 pr-8 pl-7 rounded-xl bg-white border border-[#d4d4d4] text-xs font-bold focus:outline-none focus:border-[#6b1d45]"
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
            <div className="max-h-56 overflow-y-auto divide-y divide-[#f0f0f0]">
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

      {/* Stacked Delivery Radio Box (matches reference screenshot exactly) */}
      <div className="rounded-xl border border-[#d4d4d4] divide-y divide-[#e5e5e5] overflow-hidden bg-white">
        <button
          type="button"
          onClick={() => handleSelectDelivery('stopdesk')}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-[#f8f5f7] transition"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
                deliveryType === 'stopdesk' ? 'border-[#24171f]' : 'border-[#b8b8b8]'
              }`}
            >
              {deliveryType === 'stopdesk' && (
                <span className="w-2.5 h-2.5 rounded-full bg-[#111111]" />
              )}
            </span>
            <span className="text-sm font-bold text-[#24171f] leading-snug">
              التوصيل لمكتب أندرسن
            </span>
          </span>
          <span className="text-sm font-extrabold text-[#111111] tabular-nums shrink-0" dir="ltr">
            {formatDZD(selectedWilaya.stopdeskFee)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleSelectDelivery('home')}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-[#f8f5f7] transition"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
                deliveryType === 'home' ? 'border-[#24171f]' : 'border-[#b8b8b8]'
              }`}
            >
              {deliveryType === 'home' && (
                <span className="w-2.5 h-2.5 rounded-full bg-[#111111]" />
              )}
            </span>
            <span className="text-sm font-bold text-[#24171f] leading-snug">
              التوصيل للمنزل
            </span>
          </span>
          <span className="text-sm font-extrabold text-[#111111] tabular-nums shrink-0" dir="ltr">
            {formatDZD(selectedWilaya.homeFee)}
          </span>
        </button>
      </div>

      {/* Optional Address for Home Delivery (falls back to commune on submit) */}
      {deliveryType === 'home' && (
        <label className="block">
          <span className="text-xs font-bold text-[#6c5a65]">الحي / العنوان (اختياري)</span>
          <input
            id="field-address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="الحي أو نقطة دالة قريبة (اختياري)"
            className="w-full h-11 mt-1 px-3.5 rounded-xl bg-white border border-[#d4d4d4] text-sm font-bold focus:outline-none focus:border-[#6b1d45]"
          />
        </label>
      )}

      {/* Light Gray Totals Summary Box */}
      <div className="rounded-xl bg-[#d9d9d9]/70 px-4 py-3 space-y-2 text-sm">
        <div className="flex items-center justify-between text-[#24171f]">
          <span className="font-bold">سعر المنتج</span>
          <span className="font-extrabold tabular-nums">{formatDZD(product.salePrice)}</span>
        </div>
        <div className="flex items-center justify-between text-[#24171f]">
          <span className="font-bold">سعر التوصيل</span>
          <span className="font-extrabold tabular-nums">{formatDZD(deliveryFee)}</span>
        </div>
        <div className="pt-2 border-t border-[#b8b8b8]/70 flex items-center justify-between text-base">
          <span className="font-extrabold text-[#111111]">المجموع</span>
          <span className="font-extrabold text-[#111111] tabular-nums">
            {formatDZD(totalCod)}
          </span>
        </div>
      </div>

      {/* Error Message */}
      {errorMsg && (
        <div className="p-3 rounded-xl bg-[#ffe4e6] text-[#be123c] text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Helper text + Primary Buy Now Button */}
      {soldOut ? (
        <a
          href={restockWhatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full h-13 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-md btn-press"
        >
          <MessageCircle className="w-5 h-5" />
          <span>أعلميني عند التوفر عبر واتساب</span>
        </a>
      ) : (
        <div className="space-y-2.5 pt-0.5">
          <p className="text-center text-sm font-extrabold text-[#111111] leading-snug">
            يجب الضغط على اشتري الآن لإتمام عملية الشراء ⬇️
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="w-full h-13 rounded-xl bg-[#6b1d45] hover:bg-[#4f1332] text-white text-base font-extrabold border border-[#4f1332] flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 btn-press"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>جاري تسجيل طلبيتك...</span>
              </>
            ) : (
              <>
                <span>اشتري الآن</span>
                <ArrowLeft className="w-5 h-5" />
              </>
            )}
          </button>
        </div>
      )}
    </form>
  )
}
