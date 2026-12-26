import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from '../lib/router'
import {
  User,
  Phone,
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  Loader2,
  Search,
  ChevronDown,
  MessageCircle,
  ArrowLeft,
  Check,
  X,
} from 'lucide-react'
import { WILAYAS, WILAYA_MAP } from '../data/wilayas'
import {
  getFirstAvailableColor,
  isColorOutOfStock,
  parseColorToken,
  resolveColorImage,
} from '../data/colorSwatches'
import {
  findVariantByName,
  getAllModelSizes,
  getFirstAvailableVariant,
} from '../data/colorVariants'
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

function FieldError({ id, message }) {
  if (!message) return null
  return (
    <p
      id={id}
      role="alert"
      aria-live="polite"
      className="mt-1.5 text-xs font-bold text-[#be123c] flex items-center gap-1.5"
    >
      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      <span>{message}</span>
    </p>
  )
}

export default function OrderForm({
  product,
  variants = [],
  onTotalChange,
  selectedColor,
  onColorChange,
}) {
  const navigate = useNavigate()
  const hasVariants = Array.isArray(variants) && variants.length > 0
  const sizes = useMemo(
    () =>
      hasVariants
        ? getAllModelSizes(product, variants)
        : product.sizes?.length
        ? product.sizes
        : ['S', 'M', 'L', 'XL', 'XXL'],
    [hasVariants, product, variants]
  )
  const colors = product.colors || []
  const colorImages = product.color_images || {}
  const outOfStockColors = Array.isArray(product.out_of_stock_colors)
    ? product.out_of_stock_colors
    : []

  const initialDraft = useMemo(() => readDraft(), [])
  const fallbackNames = useMemo(() => {
    const full = String(initialDraft.customerName || '').trim()
    if (!full) return { first: '', last: '' }
    const parts = full.split(/\s+/)
    return { first: parts[0] || '', last: parts.slice(1).join(' ') }
  }, [initialDraft.customerName])

  const [firstName, setFirstName] = useState(initialDraft.firstName || fallbackNames.first)
  const [lastName, setLastName] = useState(initialDraft.lastName || fallbackNames.last)
  const [internalColor, setInternalColor] = useState(() =>
    hasVariants
      ? getFirstAvailableVariant(variants)?.name || ''
      : getFirstAvailableColor(colors, outOfStockColors)
  )
  const isColorControlled = selectedColor !== undefined && typeof onColorChange === 'function'
  const color = isColorControlled ? selectedColor : internalColor
  const setColor = (next) => {
    if (isColorControlled) {
      onColorChange(next)
    } else {
      setInternalColor(next)
    }
  }

  const activeVariant = useMemo(
    () => (hasVariants ? findVariantByName(variants, color) || getFirstAvailableVariant(variants) : null),
    [hasVariants, variants, color]
  )

  const [size, setSize] = useState(() => {
    if (hasVariants && activeVariant) {
      return !activeVariant.isOutOfStock ? activeVariant.sizes?.[0] || '' : ''
    }
    return sizes[0] || ''
  })

  const isSizeAvailable = (sz) => {
    if (!hasVariants || !activeVariant) return true
    if (activeVariant.isOutOfStock) return false
    return (activeVariant.sizes || []).includes(sz)
  }

  useEffect(() => {
    if (hasVariants) {
      const targetVar = findVariantByName(variants, color) || getFirstAvailableVariant(variants)
      if (!targetVar || targetVar.isOutOfStock) {
        setSize('')
      } else if (!(targetVar.sizes || []).includes(size)) {
        setSize(targetVar.sizes?.[0] || '')
      }
    } else if (!size || !sizes.includes(size)) {
      setSize(sizes[0] || '')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color, product?.ref, hasVariants])

  useEffect(() => {
    if (!isColorControlled) {
      setInternalColor(
        hasVariants
          ? getFirstAvailableVariant(variants)?.name || ''
          : getFirstAvailableColor(colors, outOfStockColors)
      )
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.ref])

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
  const [fieldErrors, setFieldErrors] = useState({})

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

  const clearFieldError = (key) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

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
    clearFieldError('wilaya')
    clearFieldError('commune')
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

    const errors = {}
    if (firstName.trim().length < 2) {
      errors.firstName = 'يرجى كتابة الاسم الشخصي (حرفين على الأقل).'
    }
    if (lastName.trim().length < 2) {
      errors.lastName = 'يرجى كتابة اللقب (حرفين على الأقل).'
    }
    if (hasVariants && activeVariant?.isOutOfStock) {
      errors.size = 'هذا اللون منتهي حالياً — يرجى اختيار لون آخر متوفر.'
    } else if (!size || !isSizeAvailable(size)) {
      errors.size = 'يرجى اختيار مقاس متوفر لهذا اللون.'
    }
    const cleanPhone = normalizeDzPhone(phone)
    if (!isValidDzPhone(cleanPhone)) {
      errors.phone = 'أدخلي رقم هاتف جزائري صحيح يبدأ بـ 05 أو 06 أو 07 (10 أرقام).'
    }
    if (!WILAYA_MAP[wilayaCode]) {
      errors.wilaya = 'يرجى اختيار الولاية.'
    }
    if (!commune) {
      errors.commune = 'يرجى اختيار البلدية من القائمة.'
    }

    setFieldErrors(errors)

    const orderKeys = [
      { key: 'firstName', id: 'field-first-name' },
      { key: 'lastName', id: 'field-last-name' },
      { key: 'size', id: 'field-size-group' },
      { key: 'phone', id: 'field-phone' },
      { key: 'wilaya', id: 'field-wilaya' },
      { key: 'commune', id: 'field-commune' },
    ]
    const firstInvalid = orderKeys.find(({ key }) => errors[key])
    if (firstInvalid) {
      const target = document.getElementById(firstInvalid.id)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' })
        if (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'BUTTON') {
          setTimeout(() => target.focus({ preventScroll: true }), 260)
        }
      }
      if (firstInvalid.key === 'commune') {
        setCommuneOpen(true)
      }
      return
    }

    const cleanPhone2 = phone2.trim() ? normalizeDzPhone(phone2) : ''
    const fullCustomerName = `${firstName.trim()} ${lastName.trim()}`.trim()
    const submittedColor = hasVariants ? activeVariant?.name || color : color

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
        color: submittedColor,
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
      noValidate
      onSubmit={handleSubmit}
      onFocus={handleStartInteraction}
      className="bg-white rounded-2xl border border-[#6b1d45]/25 shadow-sm p-4 sm:p-5 space-y-4"
    >
      {/* Centered Form Title */}
      <h2 className="text-xl font-extrabold text-[#6b1d45] text-center pt-0.5 pb-1">
        استمارة الطلب
      </h2>

      {/* First Name */}
      <div className="scroll-mt-24">
        <label htmlFor="field-first-name" className="text-sm font-extrabold text-[#6b1d45] block mb-1.5">
          الاسم الشخصي <span className="text-[#be123c]">*</span>
        </label>
        <div
          className={`flex items-stretch min-h-[44px] h-12 rounded-xl border bg-white overflow-hidden transition focus-within:ring-2 focus-within:ring-[#6b1d45] focus-within:ring-offset-1 ${
            fieldErrors.firstName ? 'border-[#be123c]' : 'border-[#d4d4d4]'
          }`}
        >
          <span className="w-11 shrink-0 bg-[#eeeeee] border-l border-[#d4d4d4] flex items-center justify-center text-[#24171f]" aria-hidden="true">
            <User className="w-4 h-4 fill-current" />
          </span>
          <input
            id="field-first-name"
            type="text"
            autoComplete="given-name"
            value={firstName}
            onChange={(e) => {
              setFirstName(e.target.value)
              clearFieldError('firstName')
            }}
            aria-invalid={Boolean(fieldErrors.firstName)}
            aria-describedby={fieldErrors.firstName ? 'err-first-name' : undefined}
            placeholder="مثال: سارة"
            className="flex-1 min-w-0 px-3.5 text-sm font-bold text-[#24171f] bg-white focus:outline-none"
          />
        </div>
        <FieldError id="err-first-name" message={fieldErrors.firstName} />
      </div>

      {/* Last Name */}
      <div className="scroll-mt-24">
        <label htmlFor="field-last-name" className="text-sm font-extrabold text-[#6b1d45] block mb-1.5">
          اللقب <span className="text-[#be123c]">*</span>
        </label>
        <div
          className={`flex items-stretch min-h-[44px] h-12 rounded-xl border bg-white overflow-hidden transition focus-within:ring-2 focus-within:ring-[#6b1d45] focus-within:ring-offset-1 ${
            fieldErrors.lastName ? 'border-[#be123c]' : 'border-[#d4d4d4]'
          }`}
        >
          <span className="w-11 shrink-0 bg-[#eeeeee] border-l border-[#d4d4d4] flex items-center justify-center text-[#24171f]" aria-hidden="true">
            <User className="w-4 h-4 fill-current" />
          </span>
          <input
            id="field-last-name"
            type="text"
            autoComplete="family-name"
            value={lastName}
            onChange={(e) => {
              setLastName(e.target.value)
              clearFieldError('lastName')
            }}
            aria-invalid={Boolean(fieldErrors.lastName)}
            aria-describedby={fieldErrors.lastName ? 'err-last-name' : undefined}
            placeholder="مثال: بن محمد"
            className="flex-1 min-w-0 px-3.5 text-sm font-bold text-[#24171f] bg-white focus:outline-none"
          />
        </div>
        <FieldError id="err-last-name" message={fieldErrors.lastName} />
      </div>

      {/* Color Variants Thumbnail Switcher — shown BEFORE sizes when color_variants exist */}
      {hasVariants && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-extrabold text-[#6b1d45]">
              ألوان أخرى لنفس الموديل
              {activeVariant ? (
                <span className="text-xs font-bold text-[#6c5a65] mr-1.5">
                  ({activeVariant.name}
                  {activeVariant.isOutOfStock ? ' — نفد' : ''})
                </span>
              ) : null}
            </span>
          </div>
          <div
            className="flex gap-2.5 overflow-x-auto hide-scrollbar pb-1"
            role="group"
            aria-label="ألوان أخرى لنفس الموديل"
          >
            {variants.map((v) => {
              const selected = activeVariant?.name === v.name
              const thumb = v.images?.[0]
              return (
                <button
                  key={v.name}
                  type="button"
                  onClick={() => setColor(v.name)}
                  aria-pressed={selected}
                  aria-label={`${v.name}${v.isOutOfStock ? ' (نفد)' : ` (متوفر: ${v.stock})`}`}
                  className={`relative shrink-0 w-[78px] rounded-2xl overflow-hidden border-2 bg-white text-center transition btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1 ${
                    selected
                      ? 'border-[#6b1d45] ring-2 ring-[#6b1d45]/25 shadow-sm'
                      : 'border-[#e5dce1] hover:border-[#6b1d45]/45'
                  } ${v.isOutOfStock ? 'opacity-65' : ''}`}
                >
                  <div
                    className="relative aspect-[3/4] w-full overflow-hidden flex items-center justify-center"
                    style={{ backgroundColor: thumb ? '#f5eff2' : v.hex }}
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={v.name}
                        loading="lazy"
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <span
                        className="w-8 h-8 rounded-full border-2 border-white/60 shadow-inner"
                        style={{ backgroundColor: v.hex }}
                        aria-hidden="true"
                      />
                    )}
                    {selected && !v.isOutOfStock && (
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#6b1d45] text-white flex items-center justify-center shadow"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                    {v.isOutOfStock && (
                      <span className="absolute inset-x-0 bottom-0 py-0.5 bg-[#24171f]/80 text-white text-xs font-extrabold">
                        نفد
                      </span>
                    )}
                  </div>
                  <div className="px-1.5 py-1.5 flex items-center justify-center gap-1">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        v.isLight ? 'border border-[#24171f]/30' : 'border border-black/15'
                      }`}
                      style={{ backgroundColor: v.hex }}
                      aria-hidden="true"
                    />
                    <span
                      className={`text-xs font-extrabold text-[#24171f] truncate ${
                        v.isOutOfStock ? 'line-through text-[#6c5a65]' : ''
                      }`}
                    >
                      {v.name}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Size Selector — 44x44px touch targets & gap-2 (auto-updated per selected color variant) */}
      <div id="field-size-group" className="space-y-1.5 scroll-mt-24">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-extrabold text-[#6b1d45]">
            اختاري المقاس <span className="text-[#be123c]">*</span>
            {hasVariants && activeVariant && activeVariant.isOutOfStock && (
              <span className="text-xs font-bold text-[#be123c] mr-1.5">(هذا اللون منتهي حالياً)</span>
            )}
          </span>
          <button
            type="button"
            onClick={() =>
              document
                .getElementById('size-guide-section')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            className="min-h-[44px] px-2 -ml-2 rounded-xl text-xs font-bold text-[#6b1d45] hover:text-[#4f1332] hover:bg-[#f5e6ee] underline underline-offset-2 transition inline-flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1"
          >
            <span>دليل المقاسات</span>
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {sizes.map((s) => {
            const available = isSizeAvailable(s)
            const active = size === s && available
            return (
              <button
                key={s}
                type="button"
                disabled={!available}
                onClick={() => {
                  if (!available) return
                  setSize(s)
                  clearFieldError('size')
                }}
                aria-pressed={active}
                aria-disabled={!available}
                title={available ? s : `المقاس ${s} غير متوفر لهذا اللون`}
                className={`min-w-[48px] min-h-[44px] h-11 px-3.5 rounded-xl text-xs font-extrabold border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1 ${
                  !available
                    ? 'bg-[#f4f1f3] text-[#9c8d95] border-[#e2dce0] border-dashed line-through opacity-60 cursor-not-allowed'
                    : active
                    ? 'bg-[#6b1d45] text-white border-[#6b1d45] btn-press'
                    : 'bg-white text-[#24171f] border-[#d4d4d4] hover:border-[#6b1d45] btn-press'
                }`}
                dir="ltr"
              >
                {s}
              </button>
            )
          })}
        </div>
        <FieldError id="err-size" message={fieldErrors.size} />
      </div>

      {/* Legacy Color Selector — shown ONLY for models without color_variants */}
      {!hasVariants && colors.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-extrabold text-[#6b1d45]">
              اللون
              {color ? (
                <span className="text-xs font-bold text-[#6c5a65] mr-1.5">
                  ({parseColorToken(color).name}
                  {isColorOutOfStock(outOfStockColors, color) ? ' — نفد' : ''})
                </span>
              ) : null}
            </span>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="اختاري اللون">
            {colors.map((c) => {
              const sw = parseColorToken(c)
              const active = color === c
              const outOfStock = isColorOutOfStock(outOfStockColors, c)
              const hasImg = Boolean(resolveColorImage(colorImages, c))
              const textColor = sw.isLight ? '#24171f' : '#ffffff'
              const borderColor = outOfStock
                ? 'rgba(190, 18, 60, 0.55)'
                : active
                ? '#24171f'
                : sw.isLight
                ? 'rgba(36, 23, 31, 0.28)'
                : sw.hex

              return (
                <button
                  key={c}
                  type="button"
                  disabled={outOfStock}
                  onClick={() => {
                    if (!outOfStock) setColor(c)
                  }}
                  aria-pressed={active}
                  aria-disabled={outOfStock}
                  aria-label={
                    outOfStock
                      ? `اللون ${sw.name} (نفد من المخزون)`
                      : `اختيار اللون ${sw.name}${hasImg ? ' (مع صورة)' : ''}`
                  }
                  style={{
                    backgroundColor: sw.hex,
                    color: textColor,
                    borderColor,
                    borderStyle: outOfStock ? 'dashed' : 'solid',
                  }}
                  className={`min-h-[44px] h-11 px-4 rounded-full text-xs font-extrabold border-2 inline-flex items-center gap-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-2 ${
                    outOfStock
                      ? 'opacity-50 cursor-not-allowed'
                      : active
                      ? 'ring-2 ring-[#6b1d45] ring-offset-2 shadow-md scale-[1.03] btn-press'
                      : 'shadow-sm hover:opacity-95 btn-press'
                  }`}
                >
                  {active && !outOfStock && (
                    <Check className="w-3.5 h-3.5 shrink-0 stroke-[3]" aria-hidden="true" />
                  )}
                  <span className={outOfStock ? 'line-through' : ''}>{sw.name}</span>
                  {outOfStock && (
                    <span
                      className="px-1.5 py-0.5 rounded-full text-xs font-extrabold leading-none"
                      style={{
                        backgroundColor: sw.isLight ? 'rgba(190,18,60,0.16)' : 'rgba(0,0,0,0.45)',
                        color: sw.isLight ? '#9f1239' : '#ffffff',
                      }}
                    >
                      نفد
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Primary Phone */}
      <div className="scroll-mt-24">
        <label htmlFor="field-phone" className="text-sm font-extrabold text-[#6b1d45] block mb-1.5">
          رقم الهاتف <span className="text-[#be123c]">*</span>
        </label>
        <div
          className={`flex items-stretch min-h-[44px] h-12 rounded-xl border bg-white overflow-hidden transition focus-within:ring-2 focus-within:ring-[#6b1d45] focus-within:ring-offset-1 ${
            fieldErrors.phone ? 'border-[#be123c]' : 'border-[#d4d4d4]'
          }`}
        >
          <span className="w-11 shrink-0 bg-[#eeeeee] border-l border-[#d4d4d4] flex items-center justify-center text-[#24171f]" aria-hidden="true">
            <Phone className="w-4 h-4 fill-current" />
          </span>
          <input
            id="field-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value)
              clearFieldError('phone')
            }}
            aria-invalid={Boolean(fieldErrors.phone)}
            aria-describedby={fieldErrors.phone ? 'err-phone' : undefined}
            placeholder="0550123456"
            dir="ltr"
            className="flex-1 min-w-0 px-3.5 text-sm font-extrabold text-[#24171f] bg-white text-right focus:outline-none"
          />
        </div>
        <FieldError id="err-phone" message={fieldErrors.phone} />
      </div>

      {/* Secondary / Confirmation Phone — clean Arabic RTL placeholder */}
      <div className="scroll-mt-24">
        <label htmlFor="field-phone2" className="text-sm font-extrabold text-[#6b1d45] block mb-1.5">
          رقم هاتف ثاني أو أكدي رقمك الأول
        </label>
        <input
          id="field-phone2"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone2}
          onChange={(e) => setPhone2(e.target.value)}
          placeholder="اختياري (مثال: 0660000000)"
          className="w-full min-h-[44px] h-12 px-3.5 rounded-xl border border-[#d4d4d4] bg-white text-sm font-bold text-[#24171f] text-right placeholder:font-normal placeholder:text-[#6c5a65] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1 transition"
        />
      </div>

      {/* Important Notice with crisp SVG icon (no emoji) */}
      <div className="rounded-xl bg-[#fef7e0] border border-[#b8860b]/30 px-3.5 py-2.5 flex items-start gap-2 text-right">
        <AlertTriangle className="w-4 h-4 text-[#8a6300] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-xs font-extrabold text-[#24171f] leading-relaxed">
          معلومة مهمة: يتم الاتصال بكم قريباً لتأكيد الطلبية قبل الشحن.
        </p>
      </div>

      {/* Wilaya Select */}
      <div className="scroll-mt-24">
        <label htmlFor="field-wilaya" className="text-sm font-extrabold text-[#6b1d45] block mb-1.5">
          الولاية <span className="text-[#be123c]">*</span>
        </label>
        <div className="relative">
          <select
            id="field-wilaya"
            value={wilayaCode}
            onChange={(e) => handleSelectWilaya(e.target.value)}
            aria-invalid={Boolean(fieldErrors.wilaya)}
            aria-describedby={fieldErrors.wilaya ? 'err-wilaya' : undefined}
            className={`w-full min-h-[44px] h-12 pl-10 pr-3.5 rounded-xl border bg-white text-sm font-bold text-[#24171f] appearance-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1 transition ${
              fieldErrors.wilaya ? 'border-[#be123c]' : 'border-[#d4d4d4]'
            }`}
          >
            {WILAYAS.map((w) => (
              <option key={w.code} value={w.code}>
                {w.code}- {w.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#24171f] pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
        </div>
        <FieldError id="err-wilaya" message={fieldErrors.wilaya} />
      </div>

      {!selectedWilaya.andersonSupported && (
        <div className="p-2.5 rounded-xl bg-[#fef3c7] text-[#8a6300] text-xs font-bold">
          ملاحظة: سعر التوصيل لولاية {selectedWilaya.name} تقديري وسيؤكده معك فريقنا هاتفياً قبل الإرسال.
        </div>
      )}

      {/* Searchable Commune Dropdown (Arabic display, official French Anderson value) */}
      <div className="relative scroll-mt-24" ref={communeBoxRef}>
        <label htmlFor="field-commune" className="text-sm font-extrabold text-[#6b1d45] block mb-1.5">
          البلدية <span className="text-[#be123c]">*</span>
        </label>
        <button
          id="field-commune"
          type="button"
          aria-expanded={communeOpen}
          aria-invalid={Boolean(fieldErrors.commune)}
          aria-describedby={fieldErrors.commune ? 'err-commune' : undefined}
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
          className={`w-full min-h-[44px] h-12 px-3.5 rounded-xl border bg-white text-sm font-bold flex items-center justify-between gap-2 text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1 transition ${
            fieldErrors.commune ? 'border-[#be123c]' : 'border-[#d4d4d4]'
          }`}
        >
          <span className={selectedCommuneObj ? 'text-[#24171f] truncate' : 'text-[#6c5a65] font-normal'}>
            {selectedCommuneObj
              ? `${selectedCommuneObj.hasStopDesk ? '★ ' : ''}${selectedCommuneObj.ar || selectedCommuneObj.name}`
              : loadingCommunes
              ? 'جاري تحميل كل البلديات...'
              : 'اختاري البلدية...'}
          </span>
          <ChevronDown className={`w-4 h-4 text-[#24171f] shrink-0 transition ${communeOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        <FieldError id="err-commune" message={fieldErrors.commune} />

        {communeOpen && (
          <div className="absolute z-20 mt-1.5 w-full rounded-2xl bg-white border border-[#6b1d45]/30 shadow-xl overflow-hidden">
            <div className="p-2 border-b border-[#e5e5e5] bg-[#fcfafc] relative">
              <Search className="w-4 h-4 text-[#6c5a65] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <label htmlFor="field-commune-search" className="sr-only">
                ابحثي عن البلدية بالعربية أو الفرنسية
              </label>
              <input
                id="field-commune-search"
                type="text"
                autoFocus
                value={communeSearch}
                onChange={(e) => setCommuneSearch(e.target.value)}
                placeholder="ابحثي بالعربية أو الفرنسية..."
                className="w-full min-h-[44px] h-11 pr-9 pl-10 rounded-xl bg-white border border-[#d4d4d4] text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45]"
              />
              {communeSearch && (
                <button
                  type="button"
                  onClick={() => setCommuneSearch('')}
                  aria-label="مسح البحث"
                  className="absolute left-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-[#6c5a65] hover:bg-[#f5e6ee] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45]"
                >
                  <X className="w-4 h-4" />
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
                        clearFieldError('commune')
                        setCommuneOpen(false)
                        setCommuneSearch('')
                      }}
                      className="w-full min-h-[44px] h-11 px-3 rounded-xl bg-[#6b1d45] text-white text-xs font-extrabold btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1"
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
                          clearFieldError('commune')
                          setCommuneOpen(false)
                          setCommuneSearch('')
                        }}
                        className={`w-full min-h-[44px] px-3.5 py-2.5 flex flex-col items-start gap-0.5 text-right text-xs transition focus-visible:outline-none focus-visible:bg-[#f5e6ee] ${
                          active ? 'bg-[#f5e6ee] text-[#6b1d45] font-extrabold' : 'hover:bg-[#f8f5f7] text-[#24171f] font-bold'
                        }`}
                      >
                        <span className="flex items-center flex-wrap gap-1.5 w-full">
                          {c.hasStopDesk && (
                            <span className="text-[#8a6300] font-extrabold shrink-0">★</span>
                          )}
                          <span className="text-sm leading-snug">{c.ar || c.name}</span>
                          {c.hasStopDesk && (
                            <span className="text-xs text-[#6b1d45] font-bold bg-[#f5e6ee] px-2 py-0.5 rounded-md shrink-0">
                              مكتب توصيل
                            </span>
                          )}
                        </span>
                        {c.ar && (
                          <span className="text-xs text-[#6c5a65] font-normal" dir="ltr">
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
                          clearFieldError('commune')
                          setCommuneOpen(false)
                          setCommuneSearch('')
                        }}
                        className="w-full min-h-[44px] px-3.5 py-2.5 text-right text-xs font-extrabold text-[#6b1d45] bg-[#fcfafc] hover:bg-[#f5e6ee] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45]"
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

      {/* Stacked Delivery Radio Box */}
      <div
        role="radiogroup"
        aria-label="طريقة التوصيل"
        className="rounded-xl border border-[#d4d4d4] divide-y divide-[#e5e5e5] overflow-hidden bg-white"
      >
        <button
          type="button"
          role="radio"
          aria-checked={deliveryType === 'stopdesk'}
          onClick={() => handleSelectDelivery('stopdesk')}
          className="w-full min-h-[48px] px-4 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-[#f8f5f7] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6b1d45]"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
                deliveryType === 'stopdesk' ? 'border-[#6b1d45]' : 'border-[#b8b8b8]'
              }`}
            >
              {deliveryType === 'stopdesk' && (
                <span className="w-2.5 h-2.5 rounded-full bg-[#6b1d45]" />
              )}
            </span>
            <span className="text-sm font-bold text-[#24171f] leading-snug">
              التوصيل لمكتب أندرسن
            </span>
          </span>
          <span className="text-sm font-extrabold text-[#24171f] tabular-nums shrink-0">
            {formatDZD(selectedWilaya.stopdeskFee)}
          </span>
        </button>

        <button
          type="button"
          role="radio"
          aria-checked={deliveryType === 'home'}
          onClick={() => handleSelectDelivery('home')}
          className="w-full min-h-[48px] px-4 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-[#f8f5f7] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6b1d45]"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
                deliveryType === 'home' ? 'border-[#6b1d45]' : 'border-[#b8b8b8]'
              }`}
            >
              {deliveryType === 'home' && (
                <span className="w-2.5 h-2.5 rounded-full bg-[#6b1d45]" />
              )}
            </span>
            <span className="text-sm font-bold text-[#24171f] leading-snug">
              التوصيل للمنزل
            </span>
          </span>
          <span className="text-sm font-extrabold text-[#24171f] tabular-nums shrink-0">
            {formatDZD(selectedWilaya.homeFee)}
          </span>
        </button>
      </div>

      {/* Optional Address for Home Delivery (falls back to commune on submit) */}
      {deliveryType === 'home' && (
        <div>
          <label htmlFor="field-address" className="text-xs font-bold text-[#6c5a65] block">
            الحي / العنوان (اختياري)
          </label>
          <input
            id="field-address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="الحي أو نقطة دالة قريبة (اختياري)"
            className="w-full min-h-[44px] h-11 mt-1 px-3.5 rounded-xl bg-white border border-[#d4d4d4] text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1"
          />
        </div>
      )}

      {/* Light Totals Summary Box */}
      <div className="rounded-xl bg-[#f3eef1] px-4 py-3 space-y-2 text-sm">
        <div className="flex items-center justify-between text-[#24171f]">
          <span className="font-bold">سعر المنتج</span>
          <span className="font-extrabold tabular-nums">{formatDZD(product.salePrice)}</span>
        </div>
        <div className="flex items-center justify-between text-[#24171f]">
          <span className="font-bold">سعر التوصيل</span>
          <span className="font-extrabold tabular-nums">{formatDZD(deliveryFee)}</span>
        </div>
        <div className="pt-2 border-t border-[#6b1d45]/15 flex items-center justify-between text-base">
          <span className="font-extrabold text-[#6b1d45]">المجموع</span>
          <span className="font-extrabold text-[#6b1d45] tabular-nums">
            {formatDZD(totalCod)}
          </span>
        </div>
      </div>

      {/* Server/Submit Error Message */}
      {errorMsg && (
        <div
          role="alert"
          aria-live="polite"
          className="p-3 rounded-xl bg-[#ffe4e6] text-[#be123c] text-xs font-bold flex items-center gap-2"
        >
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
          className="w-full min-h-[48px] h-12 rounded-full bg-[#15803d] hover:bg-[#166534] text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-md btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-1"
        >
          <MessageCircle className="w-5 h-5" />
          <span>أعلميني عند التوفر عبر واتساب</span>
        </a>
      ) : (
        <div className="space-y-2.5 pt-0.5">
          <p className="text-center text-sm font-extrabold text-[#24171f] leading-snug inline-flex items-center justify-center gap-1.5 w-full">
            <span>يجب الضغط على اشتري الآن لإتمام عملية الشراء</span>
            <ArrowDown className="w-4 h-4 text-[#6b1d45] shrink-0" aria-hidden="true" />
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] h-13 rounded-full bg-[#6b1d45] hover:bg-[#4f1332] text-white text-base font-extrabold flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b1d45] focus-visible:ring-offset-2"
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
