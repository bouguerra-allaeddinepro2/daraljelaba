import { useEffect, useState } from 'react'
import {
  Lock,
  LogOut,
  Upload,
  Trash2,
  Save,
  Eye,
  EyeOff,
  Loader2,
  ArrowUp,
  CheckCircle2,
  AlertCircle,
  Plus,
  X,
  Check,
} from 'lucide-react'
import {
  supabase,
  isSupabaseConfigured,
  fetchPublicCatalog,
  uploadProductImage,
  saveProductMedia,
} from '../lib/supabase'
import { compressImageToWebP, formatBytes } from '../lib/imageCompress'
import { formatDZD } from '../lib/format'
import {
  PRESET_COLORS,
  isColorOutOfStock,
  normalizeColorKey,
  parseColorToken,
} from '../data/colorSwatches'

const PRESET_SIZES = ['S', 'M', 'L', 'XL', 'XXL', '3XL', 'مقاس موحّد (Standard)']

export default function AdminMediaPage() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState('')

  const [models, setModels] = useState([])
  const [loadingModels, setLoadingModels] = useState(false)
  const [savingRef, setSavingRef] = useState('')
  const [uploadingRef, setUploadingRef] = useState('')
  const [uploadProgress, setUploadProgress] = useState({ ref: '', text: '' })
  const [statusMsg, setStatusMsg] = useState({ type: 'ok', text: '' })
  const [customColorInputs, setCustomColorInputs] = useState({})
  const [knownSizesByRef, setKnownSizesByRef] = useState({})
  const [customSizeInputs, setCustomSizeInputs] = useState({})
  const [showCustomColorByRef, setShowCustomColorByRef] = useState({})

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data?.session || null)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_ev, nextSession) => {
      setSession(nextSession)
    })
    return () => sub?.subscription?.unsubscribe()
  }, [])

  const loadModels = async () => {
    setLoadingModels(true)
    try {
      const { items } = await fetchPublicCatalog({ includeUnpublished: true })
      const loaded = items.map((m) => ({
        ...m,
        images: Array.isArray(m.images) ? m.images : [],
        sizes: Array.isArray(m.sizes) ? m.sizes : ['S', 'M', 'L', 'XL', 'XXL'],
        colors: Array.isArray(m.colors) ? m.colors : [],
        color_images: m.color_images && typeof m.color_images === 'object' ? { ...m.color_images } : {},
        out_of_stock_colors: Array.isArray(m.out_of_stock_colors) ? m.out_of_stock_colors : [],
        color_variants: Array.isArray(m.color_variants) ? m.color_variants : [],
      }))
      setModels(loaded)
      setKnownSizesByRef((prev) => {
        const next = { ...prev }
        for (const m of loaded) {
          const merged = new Set([...PRESET_SIZES, ...(next[m.ref] || []), ...(m.sizes || [])])
          for (const v of m.color_variants || []) {
            for (const sz of v?.sizes || []) merged.add(sz)
          }
          next[m.ref] = Array.from(merged)
        }
        return next
      })
    } catch (err) {
      setStatusMsg({ type: 'err', text: err?.message || 'تعذّر تحميل الموديلات' })
    } finally {
      setLoadingModels(false)
    }
  }

  useEffect(() => {
    if (session || !isSupabaseConfigured) {
      loadModels()
    }
  }, [session])

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!supabase) return
    setAuthLoading(true)
    setAuthError('')
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setAuthLoading(false)
    if (error) {
      setAuthError('بيانات الدخول غير صحيحة أو الحساب غير مفعّل في Supabase Auth.')
    }
  }

  const handleLogout = async () => {
    await supabase?.auth.signOut()
    setSession(null)
  }

  const updateLocalModel = (ref, patch) => {
    setModels((prev) => prev.map((m) => (m.ref === ref ? { ...m, ...patch } : m)))
  }

  const toggleSize = (m, sz) => {
    const exists = m.sizes.includes(sz)
    const next = exists ? m.sizes.filter((s) => s !== sz) : [...m.sizes, sz]
    setKnownSizesByRef((prev) => {
      const cur = prev[m.ref] || PRESET_SIZES
      return cur.includes(sz) ? prev : { ...prev, [m.ref]: [...cur, sz] }
    })
    const nextVariants = exists
      ? (m.color_variants || []).map((v) => ({
          ...v,
          sizes: Array.isArray(v.sizes) ? v.sizes.filter((s) => s !== sz) : [],
        }))
      : m.color_variants
    updateLocalModel(m.ref, {
      sizes: next,
      ...(Array.isArray(nextVariants) ? { color_variants: nextVariants } : {}),
    })
  }

  const addCustomSize = (m) => {
    const clean = String(customSizeInputs[m.ref] || '').trim()
    if (!clean) return
    setKnownSizesByRef((prev) => {
      const cur = prev[m.ref] || PRESET_SIZES
      return cur.includes(clean) ? prev : { ...prev, [m.ref]: [...cur, clean] }
    })
    if (!m.sizes.includes(clean)) {
      updateLocalModel(m.ref, { sizes: [...m.sizes, clean] })
    }
    setCustomSizeInputs((prev) => ({ ...prev, [m.ref]: '' }))
  }

  const togglePresetColor = (m, preset) => {
    const key = normalizeColorKey(preset.name)
    const existing = m.colors.find((c) => normalizeColorKey(c) === key)
    if (existing) {
      const nextColors = m.colors.filter((c) => c !== existing)
      const nextMap = { ...(m.color_images || {}) }
      delete nextMap[existing]
      delete nextMap[preset.name]
      const nextOos = (m.out_of_stock_colors || []).filter(
        (c) => normalizeColorKey(c) !== key
      )
      updateLocalModel(m.ref, {
        colors: nextColors,
        color_images: nextMap,
        out_of_stock_colors: nextOos,
      })
    } else {
      updateLocalModel(m.ref, { colors: [...m.colors, `${preset.name}|${preset.hex}`] })
    }
  }

  const toggleColorOutOfStock = (m, rawColor) => {
    const key = normalizeColorKey(rawColor)
    const cur = Array.isArray(m.out_of_stock_colors) ? m.out_of_stock_colors : []
    const isOut = cur.some((c) => normalizeColorKey(c) === key)
    const nextOos = isOut
      ? cur.filter((c) => normalizeColorKey(c) !== key)
      : [...cur, rawColor]
    updateLocalModel(m.ref, { out_of_stock_colors: nextOos })
  }

  const addCustomColor = (m) => {
    const entry = customColorInputs[m.ref] || { name: '', hex: '#162447' }
    const name = String(entry.name || '').trim()
    if (!name) return
    const hex = entry.hex || '#162447'
    const token = `${name}|${hex}`
    const exists = m.colors.some((c) => normalizeColorKey(c) === normalizeColorKey(name))
    if (exists) {
      setStatusMsg({ type: 'err', text: `اللون «${name}» موجود مسبقاً في الموديل #${m.ref}` })
      return
    }
    updateLocalModel(m.ref, { colors: [...m.colors, token] })
    setCustomColorInputs((prev) => ({ ...prev, [m.ref]: { name: '', hex } }))
  }

  const removeColor = (m, rawColor) => {
    const nextColors = m.colors.filter((c) => c !== rawColor)
    const nextMap = { ...(m.color_images || {}) }
    for (const [k, url] of Object.entries(nextMap)) {
      if (k === rawColor || normalizeColorKey(k) === normalizeColorKey(rawColor)) {
        delete nextMap[k]
      }
      void url
    }
    const nextOos = (m.out_of_stock_colors || []).filter(
      (c) => normalizeColorKey(c) !== normalizeColorKey(rawColor)
    )
    updateLocalModel(m.ref, {
      colors: nextColors,
      color_images: nextMap,
      out_of_stock_colors: nextOos,
    })
  }

  const getLinkedColorForUrl = (m, url) => {
    const map = m.color_images || {}
    for (const [colorKey, linkedUrl] of Object.entries(map)) {
      if (linkedUrl === url) {
        const match = m.colors.find(
          (c) => c === colorKey || normalizeColorKey(c) === normalizeColorKey(colorKey)
        )
        return match || colorKey
      }
    }
    return ''
  }

  const setImageColor = (m, url, nextColorToken) => {
    const nextMap = { ...(m.color_images || {}) }
    // Remove previous link pointing to this URL
    for (const [k, v] of Object.entries(nextMap)) {
      if (v === url) delete nextMap[k]
    }
    if (nextColorToken) {
      // Remove any old URL linked to the same color name
      for (const k of Object.keys(nextMap)) {
        if (normalizeColorKey(k) === normalizeColorKey(nextColorToken)) {
          delete nextMap[k]
        }
      }
      nextMap[nextColorToken] = url
    }
    updateLocalModel(m.ref, { color_images: nextMap })
  }

  const removeImage = (m, idx) => {
    const removedUrl = m.images[idx]
    const nextImages = m.images.filter((_, i) => i !== idx)
    const nextMap = { ...(m.color_images || {}) }
    for (const [k, v] of Object.entries(nextMap)) {
      if (v === removedUrl) delete nextMap[k]
    }
    updateLocalModel(m.ref, { images: nextImages, color_images: nextMap })
  }

  const handleUploadFiles = async (ref, fileList) => {
    const files = Array.from(fileList || [])
    if (!files.length) return
    const target = models.find((m) => m.ref === ref)
    const remaining = Math.max(0, 5 - (target?.images?.length || 0))
    if (remaining === 0) {
      setStatusMsg({ type: 'err', text: `الحد الأقصى 5 صور للموديل #${ref}` })
      return
    }
    const slice = files.slice(0, remaining)
    const nonImage = slice.find((f) => !String(f?.type || '').toLowerCase().startsWith('image/'))
    if (nonImage) {
      setStatusMsg({ type: 'err', text: 'يُسمح برفع ملفات الصور فقط (JPG / PNG / WebP)' })
      return
    }
    setUploadingRef(ref)
    setUploadProgress({ ref, text: `جاري ضغط ${slice.length} صورة...` })
    setStatusMsg({ type: 'ok', text: '' })
    try {
      const uploadedUrls = []
      let totalBefore = 0
      let totalAfter = 0
      for (let i = 0; i < slice.length; i++) {
        const file = slice[i]
        setUploadProgress({ ref, text: `ضغط (${i + 1}/${slice.length})...` })
        const { blob, ext, originalSize, compressedSize, sizeSummary } = await compressImageToWebP(file)
        totalBefore += originalSize
        totalAfter += compressedSize
        setUploadProgress({ ref, text: `رفع ${sizeSummary}` })
        const url = await uploadProductImage(ref, blob, ext)
        uploadedUrls.push(url)
      }
      const nextImages = [...(target?.images || []), ...uploadedUrls]
      updateLocalModel(ref, { images: nextImages })
      const summary = `${formatBytes(totalBefore)} → ${formatBytes(totalAfter)}`
      setStatusMsg({
        type: 'ok',
        text: `تم رفع ${uploadedUrls.length} صورة للموديل #${ref} (${summary}) — اضغطي حفظ التغييرات للاعتماد`,
      })
    } catch (err) {
      setStatusMsg({ type: 'err', text: err?.message || 'فشل رفع الصور' })
    } finally {
      setUploadingRef('')
      setUploadProgress({ ref: '', text: '' })
    }
  }

  const handleSave = async (m) => {
    setSavingRef(m.ref)
    setStatusMsg({ type: 'ok', text: '' })
    try {
      const exactSizes = Array.isArray(m.sizes) ? m.sizes.filter(Boolean) : []
      const sizeSet = new Set(exactSizes)
      const prunedVariants = Array.isArray(m.color_variants)
        ? m.color_variants.map((v) => ({
            ...v,
            sizes: Array.isArray(v?.sizes) ? v.sizes.filter((s) => sizeSet.has(s)) : [],
          }))
        : []
      await saveProductMedia({
        model_ref: m.ref,
        images: m.images || [],
        sizes: exactSizes,
        colors: m.colors || [],
        out_of_stock_colors: m.out_of_stock_colors || [],
        color_images: m.color_images || {},
        color_variants: prunedVariants,
        description: m.description || '',
        is_published: m.is_published !== false,
      })
      setStatusMsg({ type: 'ok', text: `تم حفظ الموديل #${m.ref} بنجاح ومزامنته مع الموقع` })
    } catch (err) {
      setStatusMsg({ type: 'err', text: err?.message || 'فشل الحفظ' })
    } finally {
      setSavingRef('')
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="max-w-lg mx-auto px-4 py-10">
        <div className="card-luxury p-6 space-y-3 text-center">
          <Lock className="w-10 h-10 text-[#8a6300] mx-auto" aria-hidden="true" />
          <h1 className="text-lg font-extrabold text-[#162447]">إدارة صور وألوان المنتجات</h1>
          <p className="text-xs text-[#5b6475] leading-relaxed">
            لتفعيل تسجيل الدخول ورفع الصور، أضيفي قيم <span dir="ltr">VITE_SUPABASE_URL</span> و{' '}
            <span dir="ltr">VITE_SUPABASE_ANON_KEY</span> في ملف <span dir="ltr">.env</span> وشغّلي{' '}
            <span dir="ltr">supabase/website_bridge.sql</span>.
          </p>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="max-w-md mx-auto px-4 py-10">
        <form onSubmit={handleLogin} className="card-luxury p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#f2efea] text-[#162447] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-[#162447]">دخول المدير — إدارة الصور</h1>
              <p className="text-xs text-[#5b6475]">استخدمي حساب المدير المسجّل في Supabase Auth</p>
            </div>
          </div>

          <label className="block" htmlFor="admin-email">
            <span className="text-xs font-bold text-[#5b6475]">البريد الإلكتروني</span>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@dareldjellaba.dz"
              className="w-full min-h-[44px] h-11 mt-1 px-3.5 rounded-xl bg-[#faf8f5] border border-[#162447]/20 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447]"
              dir="ltr"
            />
          </label>

          <label className="block" htmlFor="admin-password">
            <span className="text-xs font-bold text-[#5b6475]">كلمة المرور</span>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[44px] h-11 mt-1 px-3.5 rounded-xl bg-[#faf8f5] border border-[#162447]/20 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447]"
              dir="ltr"
            />
          </label>

          {authError && (
            <div
              role="alert"
              aria-live="polite"
              className="p-3 rounded-xl bg-[#ffe4e6] text-[#be123c] text-xs font-bold flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={authLoading}
            className="w-full min-h-[48px] h-12 rounded-full bg-[#162447] hover:bg-[#0f1a36] text-white text-sm font-extrabold flex items-center justify-center gap-2 btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447] focus-visible:ring-offset-1"
          >
            {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>دخول</span>
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-lg font-extrabold text-[#162447]">إدارة صور وألوان الموديلات</h1>
          <p className="text-xs text-[#5b6475]">
            تُضغط الصور تلقائياً إلى WebP وتتربط كل صورة بلونها مباشرة في الموقع
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="min-h-[44px] h-11 px-4 rounded-full bg-[#f2efea] text-[#162447] text-xs font-extrabold flex items-center gap-1.5 btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447]"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>خروج</span>
        </button>
      </div>

      {statusMsg.text && (
        <div
          role={statusMsg.type === 'err' ? 'alert' : 'status'}
          aria-live="polite"
          className={`px-4 py-3 rounded-2xl text-xs font-extrabold flex items-center gap-2 ${
            statusMsg.type === 'err'
              ? 'bg-[#ffe4e6] text-[#be123c]'
              : 'bg-[#dcfce7] text-[#15803d]'
          }`}
        >
          {statusMsg.type === 'err' ? (
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {loadingModels ? (
        <div className="card-luxury p-8 text-center text-sm font-bold text-[#5b6475]">
          جاري تحميل الموديلات…
        </div>
      ) : (
        <div className="space-y-5">
          {models.map((m) => {
            const customEntry = customColorInputs[m.ref] || { name: '', hex: '#162447' }
            return (
              <div key={m.ref} className="card-luxury p-4 sm:p-5 space-y-4">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="px-2.5 py-0.5 rounded-lg bg-[#162447] text-white text-xs font-extrabold tabular-nums"
                        dir="ltr"
                      >
                        #{m.ref}
                      </span>
                      <span className="text-sm sm:text-base font-extrabold text-[#111827]">
                        {m.name}
                      </span>
                    </div>
                    <div className="text-xs text-[#5b6475] mt-1">
                      السعر: <strong className="text-[#8a6300]">{formatDZD(m.salePrice)}</strong> • المتبقي: {m.availableQty} • الصور:{' '}
                      <span dir="ltr" className="font-bold tabular-nums">
                        {m.images.length} / 5
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => updateLocalModel(m.ref, { is_published: m.is_published === false })}
                    className={`min-h-[44px] h-11 px-4 rounded-full text-xs font-extrabold flex items-center gap-1.5 btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447] ${
                      m.is_published === false
                        ? 'bg-[#ffe4e6] text-[#be123c]'
                        : 'bg-[#dcfce7] text-[#15803d]'
                    }`}
                  >
                    {m.is_published === false ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>{m.is_published === false ? 'مخفي' : 'منشور'}</span>
                  </button>
                </div>

                {/* Images Grid with per-image Color Link & Primary Badge */}
                <div className="space-y-2">
                  <div className="text-xs font-extrabold text-[#162447]">
                    صور الموديل (الحد الأقصى 5 — الصورة الأولى هي الغلاف وتظهر في التطبيق)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                    {m.images.map((url, idx) => {
                      const linkedColor = getLinkedColorForUrl(m, url)
                      return (
                        <div
                          key={`${url.slice(0, 48)}-${idx}`}
                          className="rounded-xl border border-[#162447]/15 bg-[#fdfbfc] overflow-hidden flex flex-col"
                        >
                          <div className="relative aspect-[3/4] bg-[#faf8f5]">
                            <img
                              src={url}
                              alt={`صورة ${idx + 1} للموديل ${m.name}`}
                              className="w-full h-full object-cover object-top"
                            />
                            {idx === 0 && (
                              <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-full bg-[#162447]/90 text-[#f5d78e] text-xs font-bold">
                                رئيسية · للتطبيق
                              </span>
                            )}
                            <div className="absolute top-1.5 left-1.5 flex gap-1">
                              {idx > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = [...m.images]
                                    ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
                                    updateLocalModel(m.ref, { images: next })
                                  }}
                                  aria-label={`تقديم الصورة ${idx + 1}`}
                                  title="تقديم الصورة"
                                  className="w-8 h-8 rounded-full bg-white/95 text-[#162447] flex items-center justify-center shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447]"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => removeImage(m, idx)}
                                aria-label={`حذف الصورة ${idx + 1}`}
                                title="حذف الصورة"
                                className="w-8 h-8 rounded-full bg-[#be123c] text-white flex items-center justify-center shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>

                          {/* Link this image to a color */}
                          <div className="p-2">
                            <label className="sr-only" htmlFor={`img-color-${m.ref}-${idx}`}>
                              ربط الصورة {idx + 1} بلون
                            </label>
                            <select
                              id={`img-color-${m.ref}-${idx}`}
                              value={linkedColor}
                              onChange={(e) => setImageColor(m, url, e.target.value)}
                              className="w-full min-h-[38px] px-2 rounded-lg bg-white border border-[#162447]/20 text-xs font-bold text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447]"
                            >
                              <option value="">بدون ربط لون</option>
                              {m.colors.map((c) => {
                                const sw = parseColorToken(c)
                                return (
                                  <option key={c} value={c}>
                                    {sw.name}
                                  </option>
                                )
                              })}
                            </select>
                          </div>
                        </div>
                      )
                    })}

                    {m.images.length < 5 && (
                      <label className="aspect-[3/4] min-h-[120px] rounded-xl border-2 border-dashed border-[#162447]/25 flex flex-col items-center justify-center gap-1.5 text-xs font-bold text-[#162447] cursor-pointer hover:bg-[#faf8f5] transition">
                        {uploadingRef === m.ref ? (
                          <div className="flex flex-col items-center gap-1 px-2 text-center">
                            <Loader2 className="w-5 h-5 animate-spin" />
                            {uploadProgress.ref === m.ref && uploadProgress.text && (
                              <span dir="ltr" className="text-[11px] font-bold text-[#162447] leading-tight">
                                {uploadProgress.text}
                              </span>
                            )}
                          </div>
                        ) : (
                          <>
                            <Upload className="w-5 h-5" aria-hidden="true" />
                            <span>ارفع صور</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          aria-label={`رفع صور للموديل #${m.ref}`}
                          className="hidden"
                          onChange={(e) => handleUploadFiles(m.ref, e.target.files)}
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Sizes */}
                <div className="space-y-2">
                  <span className="text-xs font-extrabold text-[#162447] block">المقاسات المتوفرة</span>
                  <div className="flex flex-wrap gap-2">
                    {(knownSizesByRef[m.ref] || PRESET_SIZES).map((sz) => {
                      const active = m.sizes.includes(sz)
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => toggleSize(m, sz)}
                          aria-pressed={active}
                          className={`min-h-[44px] min-w-[44px] px-3.5 rounded-full text-xs font-extrabold border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447] ${
                            active
                              ? 'bg-[#162447] text-white border-[#162447]'
                              : 'bg-white text-[#111827] border-[#e5e0d8] hover:border-[#162447]'
                          }`}
                        >
                          {sz}
                        </button>
                      )
                    })}
                  </div>
                  <div className="flex items-center gap-2 pt-0.5">
                    <input
                      type="text"
                      value={customSizeInputs[m.ref] || ''}
                      onChange={(e) =>
                        setCustomSizeInputs((prev) => ({ ...prev, [m.ref]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          addCustomSize(m)
                        }
                      }}
                      placeholder="مقاس آخر (مثال: 1، 2، 4XL)…"
                      className="flex-1 min-h-[40px] h-10 px-3 rounded-xl bg-[#faf8f5] border border-[#162447]/20 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447]"
                    />
                    <button
                      type="button"
                      onClick={() => addCustomSize(m)}
                      className="min-h-[40px] h-10 px-3.5 rounded-xl bg-[#f2efea] hover:bg-[#e5e0d8] text-[#162447] text-xs font-extrabold inline-flex items-center gap-1 shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>إضافة</span>
                    </button>
                  </div>
                </div>

                {/* Full Colors Palette + Custom Color Picker */}
                <div className="space-y-2">
                  <span className="text-xs font-extrabold text-[#162447] block">
                    الألوان المتوفرة ({m.colors.length})
                  </span>

                  {/* Active selected colors with 1-tap out-of-stock toggle */}
                  {m.colors.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs text-[#5b6475]">
                        اضغطي على زر الحالة بجانب أي لون لتعيينه <span className="font-bold text-[#be123c]">نفد اللون</span> أو <span className="font-bold text-[#15803d]">متوفر</span>:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {m.colors.map((c) => {
                          const sw = parseColorToken(c)
                          const soldOut = isColorOutOfStock(m.out_of_stock_colors, c)
                          return (
                            <span
                              key={c}
                              className={`min-h-[40px] pr-1.5 pl-1.5 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 transition ${
                                soldOut
                                  ? 'bg-[#fff1f2] border-[#be123c]/40 border-dashed text-[#881337]'
                                  : 'bg-white border-[#e5e0d8] text-[#111827] shadow-2xs'
                              }`}
                            >
                              <span
                                className={`min-h-[30px] px-2.5 rounded-full inline-flex items-center gap-1.5 border ${
                                  soldOut ? 'opacity-55 line-through' : ''
                                } ${
                                  sw.isLight ? 'border-[#111827]/30 text-[#111827]' : 'border-black/10 text-white'
                                }`}
                                style={{ backgroundColor: sw.hex }}
                              >
                                <span>{sw.name}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleColorOutOfStock(m, c)}
                                aria-pressed={soldOut}
                                aria-label={soldOut ? `إرجاع اللون ${sw.name} متوفر` : `تحديد اللون ${sw.name} كمنتهي`}
                                className={`min-h-[30px] px-2.5 rounded-full text-xs font-extrabold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447] ${
                                  soldOut
                                    ? 'bg-[#be123c] text-white hover:bg-[#9f1239]'
                                    : 'bg-[#ecfdf5] text-[#15803d] border border-[#bbf7d0] hover:bg-[#dcfce7]'
                                }`}
                              >
                                {soldOut ? 'نفد' : 'متوفر'}
                              </button>
                              <button
                                type="button"
                                onClick={() => removeColor(m, c)}
                                aria-label={`حذف اللون ${sw.name}`}
                                className="w-7 h-7 rounded-full text-[#5b6475] hover:bg-[#162447]/10 hover:text-[#162447] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447]"
                              >
                                <X className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </span>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {/* Circular Swatches (44x44px touch targets) + '+ لون آخر' */}
                  <div className="grid grid-cols-5 sm:grid-cols-7 md:grid-cols-8 gap-x-2 gap-y-3 pt-1">
                    {PRESET_COLORS.map((preset) => {
                      const active = m.colors.some(
                        (c) => normalizeColorKey(c) === normalizeColorKey(preset.name)
                      )
                      const presetSw = parseColorToken(`${preset.name}|${preset.hex}`)
                      return (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => togglePresetColor(m, preset)}
                          aria-pressed={active}
                          aria-label={preset.name}
                          className="flex flex-col items-center gap-1 group focus-visible:outline-none"
                        >
                          <span
                            style={{ backgroundColor: preset.hex }}
                            className={`w-11 h-11 rounded-full flex items-center justify-center transition btn-press ${
                              active
                                ? 'ring-2 ring-[#162447] ring-offset-2 shadow-md scale-[1.04]'
                                : presetSw.isLight
                                ? 'border border-[#111827]/25 group-hover:scale-105'
                                : 'border border-black/10 group-hover:scale-105'
                            }`}
                          >
                            {active && (
                              <Check
                                className={`w-4 h-4 stroke-[3] ${
                                  presetSw.isLight ? 'text-[#162447]' : 'text-white'
                                }`}
                                aria-hidden="true"
                              />
                            )}
                          </span>
                          <span
                            className={`text-[11px] leading-tight text-center line-clamp-1 ${
                              active ? 'font-extrabold text-[#162447]' : 'font-semibold text-[#5b6475]'
                            }`}
                          >
                            {preset.name}
                          </span>
                        </button>
                      )
                    })}

                    <button
                      type="button"
                      onClick={() =>
                        setShowCustomColorByRef((prev) => ({
                          ...prev,
                          [m.ref]: !prev[m.ref],
                        }))
                      }
                      aria-expanded={Boolean(showCustomColorByRef[m.ref])}
                      className="flex flex-col items-center gap-1 group focus-visible:outline-none"
                    >
                      <span className="w-11 h-11 rounded-full border-2 border-dashed border-[#162447]/35 bg-[#faf8f5] text-[#162447] flex items-center justify-center group-hover:border-[#162447] transition btn-press">
                        <Plus className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <span className="text-[11px] font-extrabold text-[#162447] leading-tight text-center">
                        لون آخر
                      </span>
                    </button>
                  </div>

                  {/* Custom color name + color picker (toggled by '+ لون آخر') */}
                  {showCustomColorByRef[m.ref] && (
                    <div className="flex items-center gap-2 pt-1 flex-wrap sm:flex-nowrap">
                      <label className="sr-only" htmlFor={`custom-hex-${m.ref}`}>
                        اختر درجة اللون المخصّص
                      </label>
                      <input
                        id={`custom-hex-${m.ref}`}
                        type="color"
                        value={customEntry.hex}
                        onChange={(e) =>
                          setCustomColorInputs((prev) => ({
                            ...prev,
                            [m.ref]: { ...customEntry, hex: e.target.value },
                          }))
                        }
                        className="w-11 h-11 p-1 rounded-xl border border-[#e5e0d8] bg-white cursor-pointer shrink-0"
                      />
                      <label className="sr-only" htmlFor={`custom-color-${m.ref}`}>
                        اسم لون مخصّص
                      </label>
                      <input
                        id={`custom-color-${m.ref}`}
                        type="text"
                        value={customEntry.name}
                        onChange={(e) =>
                          setCustomColorInputs((prev) => ({
                            ...prev,
                            [m.ref]: { ...customEntry, name: e.target.value },
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            addCustomColor(m)
                          }
                        }}
                        placeholder="اسم اللون (مثال: بيستاش، غرونا، كراميل)…"
                        className="flex-1 min-w-[160px] min-h-[44px] h-11 px-3 rounded-xl bg-[#faf8f5] border border-[#162447]/20 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447]"
                      />
                      <button
                        type="button"
                        onClick={() => addCustomColor(m)}
                        className="min-h-[44px] h-11 px-4 rounded-xl bg-[#162447] text-white hover:bg-[#0f1a36] text-xs font-extrabold inline-flex items-center gap-1 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447]"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        <span>إضافة</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Description */}
                <label className="block" htmlFor={`desc-${m.ref}`}>
                  <span className="text-xs font-bold text-[#5b6475]">وصف الموديل</span>
                  <textarea
                    id={`desc-${m.ref}`}
                    rows={2}
                    value={m.description || ''}
                    onChange={(e) => updateLocalModel(m.ref, { description: e.target.value })}
                    placeholder="وصف القماش والتطريز والتفاصيل…"
                    className="w-full mt-1 p-3 rounded-xl bg-[#faf8f5] border border-[#162447]/20 text-xs font-bold resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447]"
                  />
                </label>

                <button
                  type="button"
                  disabled={savingRef === m.ref}
                  onClick={() => handleSave(m)}
                  className="min-h-[44px] h-11 px-6 rounded-full bg-[#162447] hover:bg-[#0f1a36] text-white text-xs font-extrabold inline-flex items-center gap-2 btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162447] focus-visible:ring-offset-1"
                >
                  {savingRef === m.ref ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>حفظ التغييرات</span>
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
