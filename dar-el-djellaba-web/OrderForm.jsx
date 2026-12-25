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
  Building2,
  Check,
} from 'lucide-react'
import { WILAYAS, WILAYA_MAP } from '../data/wilayas'
import { getColorDisplayName, getColorHex, isLightHex } from '../data/colorSwatches'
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
        if (
          parsed?.at &&
          Date.now() - parsed.at < 24 * 3600 * 1000 &&
          Array.isArray(parsed.list) &&
          parsed.list.length > 0
        ) {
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
        if (
          !active ||
          !payload?.ok ||
          !Array.isArray(payload.communes) ||
          payload.communes.length === 0
        ) {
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

  // Full list of communes for this wilaya
  const allCommunesForWilaya = useMemo(() => {
    const list = liveCommunes[wilayaCode] || COMMUNES_BY_WILAYA[wilayaCode] || []
    return list
      .map((c) => ({
        ...c,
        ar: c.ar || lookupCommuneAr(c.name),
      }))
      .sort((a, b) => Number(Boolean(b.hasStopDesk)) - Number(Boolean(a.hasStopDesk)))
  }, [wilayaCode, liveCommunes])

  // Only communes with an Anderson Stop Desk office
  const stopDeskCommunes = useMemo(
    () => allCommunesForWilaya.filter((c) => Boolean(c.hasStopDesk)),
    [allCommunesForWilaya]
  )

  // Strictly filter by Stop Desk when deliveryType === 'stopdesk'
  const availableCommunes = useMemo(() => {
    return deliveryType === 'stopdesk' ? stopDeskCommunes : allCommunesForWilaya
  }, [deliveryType, stopDeskCommunes, allCommunesForWilaya])

  const noStopDeskInWilaya = deliveryType === 'stopdesk' && stopDeskCommunes.length === 0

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
    if (commune && deliveryType === 'home') {
      return {
        name: commune,
        ar: lookupCommuneAr(commune) || commune,
        hasStopDesk: false,
        isCustom: true,
      }
    }
    return null
  }, [availableCommunes, commune, deliveryType])

  // Keep selected commune valid when switching between stopdesk/home or changing wilaya
  useEffect(() => {
    if (deliveryType === 'stopdesk') {
      if (commune && !stopDeskCommunes.some((c) => c.name === commune)) {
        // Clear non-stopdesk commune when in Stop Desk mode
        setCommune(stopDeskCommunes.length === 1 ? stopDeskCommunes[0].name : '')
      } else if (!commune && stopDeskCommunes.length === 1) {
        // Handy auto-select when wilaya has only one Anderson office
        setCommune(stopDeskCommunes[0].name)
      }
    } else if (commune) {
      const existsInWilaya = allCommunesForWilaya.some((c) => c.name === commune)
      if (!existsInWilaya && selectedCommuneObj && !selectedCommuneObj.isCustom) {
        setCommune('')
      }
    }
  }, [wilayaCode, deliveryType, stopDeskCommunes, allCommunesForWilaya, commune, selectedCommuneObj])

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
    if (nextType === 'stopdesk') {
      const currentValid = stopDeskCommunes.some((c) => c.name === commune)
      if (!currentValid) {
        setCommune(stopDeskCommunes.length === 1 ? stopDeskCommunes[0].name : '')
      }
    }
  }

  const restockWhatsAppUrl = buildWhatsAppUrl(
    `السلام عليكم دار الجلابة، قولولي كي يتوفر هاد الموديل:\n${product.name}\nرقم الموديل: #${product.ref}`
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setErrorMsg('')

    if (soldOut) {
      setErrorMsg('سمحيلنا، هاد الموديل خلاص من الستوك دروك.')
      return
    }
    if (!size) {
      setErrorMsg('خيري القياس من فضلك.')
      return
    }
    if (firstName.trim().length < 2) {
      setErrorMsg('كتبي الاسم تاعك من فضلك.')
      document.getElementById('field-first-name')?.focus()
      return
    }
    if (lastName.trim().length < 2) {
      setErrorMsg('كتبي اللقب تاعك من فضلك.')
      document.getElementById('field-last-name')?.focus()
      return
    }
    const cleanPhone = normalizeDzPhone(phone)
    if (!isValidDzPhone(cleanPhone)) {
      setErrorMsg('كتبي نيميرو صحيح يبدأ بـ 05 ولا 06 ولا 07 (10 أرقام).')
      document.getElementById('field-phone')?.focus()
      return
    }
    const cleanPhone2 = phone2.trim() ? normalizeDzPhone(phone2) : ''
    if (noStopDeskInWilaya) {
      setErrorMsg(`ما كانش مكتب Anderson في ولاية ${selectedWilaya.name} دروك، بدّلي للتوصيل للدار.`)
      return
    }
    if (!commune) {
      setErrorMsg(
        deliveryType === 'stopdesk'
          ? 'خيري بلدية فيها مكتب Anderson من القائمة.'
          : 'خيري البلدية من القائمة.'
      )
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
        address: deliveryType === 'home' ? address.trim() || commune : '',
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
      setErrorMsg(err?.message || 'صرات مشكلة كي بعثنا الكوموند، عاودي جربي من فضلك.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      id="cod-order-form"
      onSubmit={handleSubmit}
      onFocus={handleStartInteraction}
      className="bg-white rounded-2xl border border-[var(--color-brand)]/25 shadow-sm p-4 sm:p-5 space-y-4"
    >
      {/* Centered Form Title */}
      <h2 className="font-display text-2xl font-bold text-[var(--color-brand)] text-center pt-0.5 pb-1">
        استمارة الطلب
      </h2>

      {/* 1. Size Selector */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-extrabold text-[var(--color-brand)]">
            اختاري القياس <span className="text-[var(--color-danger)]">*</span>
          </span>
          <button
            type="button"
            onClick={() =>
              document
                .getElementById('size-guide-section')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            className="text-xs font-bold text-[var(--color-accent-dark)] hover:text-[var(--color-brand)] underline underline-offset-2"
          >
            دليل المقاسات
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {sizes.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSize(s)}
              className={`min-w-[48px] h-10 px-3.5 rounded-xl text-xs font-extrabold border btn-press ${
                size === s
                  ? 'bg-[var(--color-brand)] text-white border-[var(--color-brand)]'
                  : 'bg-white text-[var(--color-ink)] border-[var(--color-line-strong)] hover:border-[var(--color-brand)]'
              }`}
              dir="ltr"
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Optional Color Selector with real visual color swatches */}
      {colors.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-extrabold text-[var(--color-brand)]">اللون</span>
            {color && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-ink)]">
                <span
                  className="w-3.5 h-3.5 rounded-full inline-block shrink-0"
                  style={{
                    backgroundColor: getColorHex(color),
                    border: isLightHex(getColorHex(color))
                      ? '1px solid #C8BEB4'
                      : '1px solid rgba(0,0,0,0.12)',
                  }}
                />
                <span>{getColorDisplayName(color)}</span>
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => {
              const hex = getColorHex(c)
              const light = isLightHex(hex)
              const label = getColorDisplayName(c)
              const active = color === c
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className="h-10 px-3 rounded-xl text-xs font-bold border inline-flex items-center gap-2 btn-press"
                  style={
                    active
                      ? {
                          backgroundColor: hex,
                          borderColor: light ? '#5B1633' : hex,
                          color: light ? '#1C1518' : '#FFFFFF',
                          boxShadow: '0 2px 8px rgba(28,21,24,0.16)',
                        }
                      : {
                          backgroundColor: '#FFFFFF',
                          borderColor: 'var(--color-line-strong)',
                          color: 'var(--color-ink)',
                        }
                  }
                >
                  <span
                    className="w-4 h-4 rounded-full inline-flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: active && !light ? 'rgba(255,255,255,0.22)' : hex,
                      border: light
                        ? '1px solid #C8BEB4'
                        : active
                        ? '1px solid rgba(255,255,255,0.5)'
                        : '1px solid rgba(0,0,0,0.12)',
                    }}
                  >
                    {active && (
                      <Check
                        className="w-2.5 h-2.5"
                        style={{ color: light ? '#1C1518' : '#FFFFFF' }}
                      />
                    )}
                  </span>
                  <span>{label}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* 3. First Name */}
      <label className="block">
        <span className="text-sm font-extrabold text-[var(--color-brand)] block mb-1.5">
          الاسم <span className="text-[var(--color-danger)]">*</span>
        </span>
        <div className="flex items-stretch h-12 rounded-xl border border-[var(--color-line-strong)] bg-white overflow-hidden focus-within:border-[var(--color-brand)] focus-within:ring-2 focus-within:ring-[var(--color-brand)]/15">
          <span className="w-11 shrink-0 bg-[var(--color-surface-warm)] border-l border-[var(--color-line-strong)] flex items-center justify-center text-[var(--color-brand)]">
            <User className="w-4 h-4" />
          </span>
          <input
            id="field-first-name"
            required
            autoComplete="given-name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="مثال: سارة"
            className="flex-1 min-w-0 px-3.5 text-sm font-bold text-[var(--color-ink)] bg-white focus:outline-none"
          />
        </div>
      </label>

      {/* 4. Last Name */}
      <label className="block">
        <span className="text-sm font-extrabold text-[var(--color-brand)] block mb-1.5">
          اللقب <span className="text-[var(--color-danger)]">*</span>
        </span>
        <div className="flex items-stretch h-12 rounded-xl border border-[var(--color-line-strong)] bg-white overflow-hidden focus-within:border-[var(--color-brand)] focus-within:ring-2 focus-within:ring-[var(--color-brand)]/15">
          <span className="w-11 shrink-0 bg-[var(--color-surface-warm)] border-l border-[var(--color-line-strong)] flex items-center justify-center text-[var(--color-brand)]">
            <User className="w-4 h-4" />
          </span>
          <input
            id="field-last-name"
            required
            autoComplete="family-name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder="مثال: بن محمد"
            className="flex-1 min-w-0 px-3.5 text-sm font-bold text-[var(--color-ink)] bg-white focus:outline-none"
          />
        </div>
      </label>

      {/* 5. Primary Phone */}
      <label className="block">
        <span className="text-sm font-extrabold text-[var(--color-brand)] block mb-1.5">
          رقم الهاتف <span className="text-[var(--color-danger)]">*</span>
        </span>
        <div className="flex items-stretch h-12 rounded-xl border border-[var(--color-line-strong)] bg-white overflow-hidden focus-within:border-[var(--color-brand)] focus-within:ring-2 focus-within:ring-[var(--color-brand)]/15">
          <span className="w-11 shrink-0 bg-[var(--color-surface-warm)] border-l border-[var(--color-line-strong)] flex items-center justify-center text-[var(--color-brand)]">
            <Phone className="w-4 h-4" />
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
            className="flex-1 min-w-0 px-3.5 text-sm font-extrabold text-[var(--color-ink)] bg-white text-right focus:outline-none"
          />
        </div>
      </label>

      {/* 6. Secondary / Confirmation Phone */}
      <label className="block">
        <span className="text-sm font-extrabold text-[var(--color-brand)] block mb-1.5">
          نيميرو ثاني (اختياري)
        </span>
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone2}
          onChange={(e) => setPhone2(e.target.value)}
          placeholder="0660... (اختياري)"
          dir="ltr"
          className="w-full h-12 px-3.5 rounded-xl border border-[var(--color-line-strong)] bg-white text-sm font-bold text-[var(--color-ink)] text-right focus:outline-none focus:border-[var(--color-brand)] focus:ring-2 focus:ring-[var(--color-brand)]/15"
        />
      </label>

      {/* Important Notice */}
      <p className="text-center text-xs sm:text-[13px] font-bold text-[var(--color-ink)] bg-[var(--color-gold-soft)] border border-[var(--color-accent)]/25 rounded-xl py-2.5 px-3 leading-relaxed">
        معلومة مهمة: راح نعيطولك كي تجهز الكوموند تاعك باش نأكدوها قبل ما نبعثوها، ماشي دروك.
      </p>

      {/* 7. Wilaya Select */}
      <label className="block">
        <span className="text-sm font-extrabold text-[var(--color-brand)] block mb-1.5">
          الولاية <span className="text-[var(--color-danger)]">*</span>
        </span>
        <div className="relative">
          <select
            id="field-wilaya"
            value={wilayaCode}
            onChange={(e) => handleSelectWilaya(e.target.value)}
            className="w-full h-12 pl-10 pr-3.5 rounded-xl border border-[var(--color-line-strong)] bg-white text-sm font-bold text-[var(--color-ink)] appearance-none focus:outline-none focus:border-[var(--color-brand)] focus:ring-2 focus:ring-[var(--color-brand)]/15"
          >
            {WILAYAS.map((w) => (
              <option key={w.code} value={w.code}>
                {w.code}- {w.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[var(--color-brand)] pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
        </div>
      </label>

      {!selectedWilaya.andersonSupported && (
        <div className="p-2.5 rounded-xl bg-[var(--color-gold-soft)] text-[var(--color-amber-ink)] text-xs font-bold">
          ملاحظة: سومة التوصيل لولاية {selectedWilaya.name} تقديرية ونأكدوها معاك في التيليفون قبل ما نبعثو.
        </div>
      )}

      {/* 8. Stacked Delivery Radio Box (Moved before Commune so Stop Desk filters the communes list!) */}
      <div className="space-y-1.5">
        <span className="text-sm font-extrabold text-[var(--color-brand)] block">
          طريقة التوصيل <span className="text-[var(--color-danger)]">*</span>
        </span>
        <div className="rounded-xl border border-[var(--color-line-strong)] divide-y divide-[var(--color-line)] overflow-hidden bg-white">
          <button
            type="button"
            onClick={() => handleSelectDelivery('stopdesk')}
            className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 text-right transition-colors ${
              deliveryType === 'stopdesk'
                ? 'bg-[var(--color-brand-soft)]/60'
                : 'hover:bg-[var(--color-surface-warm)]/60'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <span
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  deliveryType === 'stopdesk'
                    ? 'border-[var(--color-brand)]'
                    : 'border-[var(--color-line-strong)]'
                }`}
              >
                {deliveryType === 'stopdesk' && (
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-brand)]" />
                )}
              </span>
              <span className="text-sm font-bold text-[var(--color-ink)] leading-snug">
                التوصيل لمكتب أندرسن (Stop Desk)
              </span>
            </span>
            <span
              className="text-sm font-extrabold text-[var(--color-brand)] tabular-nums shrink-0"
              dir="ltr"
            >
              {formatDZD(selectedWilaya.stopdeskFee)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectDelivery('home')}
            className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 text-right transition-colors ${
              deliveryType === 'home'
                ? 'bg-[var(--color-brand-soft)]/60'
                : 'hover:bg-[var(--color-surface-warm)]/60'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <span
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  deliveryType === 'home'
                    ? 'border-[var(--color-brand)]'
                    : 'border-[var(--color-line-strong)]'
                }`}
              >
                {deliveryType === 'home' && (
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-brand)]" />
                )}
              </span>
              <span className="text-sm font-bold text-[var(--color-ink)] leading-snug">
                التوصيل للدار
              </span>
            </span>
            <span
              className="text-sm font-extrabold text-[var(--color-brand)] tabular-nums shrink-0"
              dir="ltr"
            >
              {formatDZD(selectedWilaya.homeFee)}
            </span>
          </button>
        </div>
      </div>

      {/* 9. Searchable Commune Dropdown، strictly filtered to Stop Desk offices when deliveryType === 'stopdesk' */}
      <div className="relative space-y-1.5" ref={communeBoxRef}>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-sm font-extrabold text-[var(--color-brand)]">
            {deliveryType === 'stopdesk' ? 'البلدية لي فيها مكتب Anderson' : 'البلدية'}{' '}
            <span className="text-[var(--color-danger)]">*</span>
          </span>
          {deliveryType === 'stopdesk' && !noStopDeskInWilaya && (
            <span className="text-[11px] font-bold text-[var(--color-accent-dark)] bg-[var(--color-gold-soft)] px-2 py-0.5 rounded-md tabular-nums">
              {stopDeskCommunes.length} {stopDeskCommunes.length === 1 ? 'مكتب متوفر' : 'مكاتب متوفرة'}
            </span>
          )}
        </div>

        {deliveryType === 'stopdesk' && (
          <p className="text-xs text-[var(--color-muted)] bg-[var(--color-surface-warm)] border border-[var(--color-line)] rounded-xl px-3 py-2 flex items-start gap-2 leading-relaxed">
            <Building2 className="w-4 h-4 text-[var(--color-brand)] shrink-0 mt-0.5" />
            <span>
              الموقع والتطبيق مربوطين مباشرة مع <strong>Anderson</strong>، كي تخيري المكتب يخرجولك غير البلديات لي فيهم مكتب Anderson متوفر.
            </span>
          </p>
        )}

        {noStopDeskInWilaya ? (
          <div className="p-3.5 rounded-xl bg-[var(--color-gold-soft)] border border-[var(--color-accent)]/35 space-y-2.5 text-center">
            <p className="text-xs font-bold text-[var(--color-amber-ink)] leading-relaxed">
              ما كانش مكتب Anderson مسجّل في ولاية {selectedWilaya.name} دروك.
            </p>
            <button
              type="button"
              onClick={() => handleSelectDelivery('home')}
              className="h-9 px-4 rounded-xl bg-[var(--color-brand)] text-white text-xs font-bold btn-press"
            >
              بدّلي للتوصيل للدار
            </button>
          </div>
        ) : (
          <>
            <button
              id="field-commune"
              type="button"
              onClick={() => {
                setCommuneOpen((v) => {
                  const next = !v
                  if (next) {
                    setTimeout(() => {
                      communeBoxRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'center',
                      })
                    }, 60)
                  }
                  return next
                })
              }}
              className="w-full h-12 px-3.5 rounded-xl border border-[var(--color-line-strong)] bg-white text-sm font-bold flex items-center justify-between gap-2 text-right focus:outline-none focus:border-[var(--color-brand)] focus:ring-2 focus:ring-[var(--color-brand)]/15"
            >
              <span
                className={
                  selectedCommuneObj
                    ? 'text-[var(--color-ink)] truncate'
                    : 'text-[var(--color-muted)] font-normal'
                }
              >
                {selectedCommuneObj
                  ? `${selectedCommuneObj.ar || selectedCommuneObj.name}${
                      deliveryType === 'stopdesk' ? ' (مكتب Anderson)' : ''
                    }`
                  : loadingCommunes
                  ? 'جاري تحميل البلديات من Anderson...'
                  : deliveryType === 'stopdesk'
                  ? 'اختاري بلدية فيها مكتب Anderson...'
                  : 'اختاري البلدية...'}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[var(--color-brand)] shrink-0 transition-transform ${
                  communeOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {communeOpen && (
              <div className="absolute z-20 mt-1.5 w-full rounded-2xl bg-white border border-[var(--color-brand)]/30 shadow-xl overflow-hidden">
                <div className="p-2 border-b border-[var(--color-line)] bg-[var(--color-surface-warm)]/60 relative">
                  <Search className="w-4 h-4 text-[var(--color-muted)] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    autoFocus
                    value={communeSearch}
                    onChange={(e) => setCommuneSearch(e.target.value)}
                    placeholder="ابحثي بالعربية ولا الفرنسية..."
                    className="w-full h-9 pr-8 pl-7 rounded-xl bg-white border border-[var(--color-line-strong)] text-xs font-bold focus:outline-none focus:border-[var(--color-brand)]"
                  />
                  {communeSearch && (
                    <button
                      type="button"
                      onClick={() => setCommuneSearch('')}
                      aria-label="مسح البحث"
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-muted)]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="max-h-56 overflow-y-auto divide-y divide-[var(--color-line)]/70">
                  {filteredCommunes.length === 0 ? (
                    <div className="p-3.5 text-center space-y-2">
                      <div className="text-xs text-[var(--color-muted)] font-semibold">
                        {deliveryType === 'stopdesk'
                          ? 'ما كانش مكتب Anderson مطابق للبحث هادا في هاد الولاية.'
                          : 'هاد البلدية ما لقيناهاش في القائمة.'}
                      </div>
                      {deliveryType === 'home' && communeSearch.trim().length >= 2 && (
                        <button
                          type="button"
                          onClick={() => {
                            setCommune(communeSearch.trim())
                            setCommuneOpen(false)
                            setCommuneSearch('')
                          }}
                          className="w-full h-9 px-3 rounded-xl bg-[var(--color-brand)] text-white text-xs font-bold btn-press"
                        >
                          استعمل: {communeSearch.trim()}
                        </button>
                      )}
                      {deliveryType === 'stopdesk' && (
                        <button
                          type="button"
                          onClick={() => {
                            setCommuneOpen(false)
                            handleSelectDelivery('home')
                          }}
                          className="w-full h-9 px-3 rounded-xl bg-[var(--color-brand-soft)] text-[var(--color-brand)] text-xs font-bold btn-press"
                        >
                          بدّلي للتوصيل للدار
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
                            className={`w-full px-3.5 py-2.5 flex flex-col items-start gap-0.5 text-right text-xs transition-colors ${
                              active
                                ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] font-extrabold'
                                : 'hover:bg-[var(--color-surface-warm)] text-[var(--color-ink)] font-bold'
                            }`}
                          >
                            <span className="flex items-center flex-wrap gap-1.5 w-full">
                              <span className="text-[13px] leading-snug">{c.ar || c.name}</span>
                              {c.hasStopDesk && (
                                <span className="text-[11px] text-[var(--color-brand)] font-bold bg-[var(--color-gold-soft)] border border-[var(--color-accent)]/25 px-1.5 py-0.5 rounded-md shrink-0">
                                  مكتب Anderson
                                </span>
                              )}
                            </span>
                            {c.ar && (
                              <span
                                className="text-[11px] text-[var(--color-muted)] font-normal"
                                dir="ltr"
                              >
                                {c.name}
                              </span>
                            )}
                          </button>
                        )
                      })}
                      {deliveryType === 'home' &&
                        communeSearch.trim().length >= 2 &&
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
                            className="w-full px-3.5 py-2.5 text-right text-xs font-bold text-[var(--color-brand)] bg-[var(--color-surface-warm)]/60 hover:bg-[var(--color-brand-soft)]"
                          >
                            استعمل اسم آخر: {communeSearch.trim()}
                          </button>
                        )}
                    </>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Optional Address for Home Delivery */}
      {deliveryType === 'home' && (
        <label className="block">
          <span className="text-xs font-bold text-[var(--color-muted)]">
            الحي ولا العنوان (اختياري)
          </span>
          <input
            id="field-address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="مثال: حي 20 أوت، قدام المسجد (اختياري)"
            className="w-full h-11 mt-1 px-3.5 rounded-xl bg-white border border-[var(--color-line-strong)] text-sm font-semibold focus:outline-none focus:border-[var(--color-brand)]"
          />
        </label>
      )}

      {/* Totals Summary Box */}
      <div className="rounded-xl bg-[var(--color-surface-warm)] border border-[var(--color-line)] px-4 py-3.5 space-y-2 text-sm">
        <div className="flex items-center justify-between text-[var(--color-ink)]">
          <span className="font-semibold">سعر الجلابة</span>
          <span className="font-bold tabular-nums" dir="ltr">
            {formatDZD(product.salePrice)}
          </span>
        </div>
        <div className="flex items-center justify-between text-[var(--color-ink)]">
          <span className="font-semibold">
            التوصيل ({deliveryType === 'stopdesk' ? 'مكتب Anderson' : 'للدار'})
          </span>
          <span className="font-bold tabular-nums" dir="ltr">
            {formatDZD(deliveryFee)}
          </span>
        </div>
        <div className="pt-2 border-t border-[var(--color-line-strong)] flex items-center justify-between text-base">
          <span className="font-extrabold text-[var(--color-brand)]">المجموع كي توصلك</span>
          <span className="font-extrabold text-[var(--color-brand)] tabular-nums" dir="ltr">
            {formatDZD(totalCod)}
          </span>
        </div>
      </div>

      {/* Error Message */}
      {errorMsg && (
        <div className="p-3 rounded-xl bg-[var(--color-danger-soft)] text-[var(--color-danger)] text-xs font-bold flex items-center gap-2">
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
          className="w-full h-13 rounded-xl bg-[var(--color-success)] hover:bg-[var(--color-success-dark)] text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm btn-press"
        >
          <MessageCircle className="w-5 h-5" />
          <span>قولولي كي تتوفر في واتساب</span>
        </a>
      ) : (
        <div className="space-y-2.5 pt-0.5">
          <p className="text-center text-sm font-bold text-[var(--color-ink)] leading-snug">
            ضغطي على اشتري الآن باش تتأكد الكوموند تاعك
          </p>
          <button
            type="submit"
            disabled={submitting || noStopDeskInWilaya}
            className="w-full h-13 rounded-xl bg-[var(--color-brand)] hover:bg-[var(--color-brand-dark)] text-white text-base font-extrabold border border-[var(--color-brand-dark)] flex items-center justify-center gap-2 shadow-sm disabled:opacity-55 btn-press"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>رانا نسجلو الكوموند تاعك...</span>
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
