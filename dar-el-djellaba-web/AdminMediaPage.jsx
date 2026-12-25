import { useEffect, useMemo, useState } from 'react'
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
  Search,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react'
import {
  supabase,
  isSupabaseConfigured,
  fetchPublicCatalog,
  uploadProductImage,
  saveProductMedia,
} from '../lib/supabase'
import { compressImageToWebP } from '../lib/imageCompress'
import { formatDZD } from '../lib/format'
import { PRESET_COLORS, getColorDisplayName, getColorHex, isLightHex } from '../data/colorSwatches'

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
  const [statusMsg, setStatusMsg] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [copiedRef, setCopiedRef] = useState('')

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
      setModels(
        items.map((m) => ({
          ...m,
          sizesText: (m.sizes || ['S', 'M', 'L', 'XL', 'XXL']).join(', '),
          colorsText: (m.colors || []).join(', '),
        }))
      )
    } catch (err) {
      setStatusMsg(err?.message || 'ما قدرناش نحمّلو الموديلات')
    } finally {
      setLoadingModels(false)
    }
  }

  useEffect(() => {
    if (session || !isSupabaseConfigured) {
      loadModels()
    }
  }, [session])

  const stats = useMemo(() => {
    const total = models.length
    const published = models.filter((m) => m.is_published !== false).length
    const lowStock = models.filter(
      (m) => Number(m.availableQty) > 0 && Number(m.availableQty) <= 5
    ).length
    const soldOut = models.filter((m) => Number(m.availableQty) <= 0).length
    return { total, published, lowStock, soldOut }
  }, [models])

  const filteredModels = useMemo(() => {
    const q = query.trim().toLowerCase()
    return models.filter((m) => {
      const qty = Number(m.availableQty) || 0
      if (filter === 'published' && m.is_published === false) return false
      if (filter === 'hidden' && m.is_published !== false) return false
      if (filter === 'low' && !(qty > 0 && qty <= 5)) return false
      if (filter === 'out' && qty > 0) return false
      if (!q) return true
      return (
        String(m.ref).toLowerCase().includes(q) ||
        String(m.name).toLowerCase().includes(q) ||
        String(m.fabric || '').toLowerCase().includes(q)
      )
    })
  }, [models, filter, query])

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
      setAuthError('معلومات الدخول ماشي صحيحة ولا الحساب ما راهش مفعّل في Supabase Auth.')
    }
  }

  const handleLogout = async () => {
    await supabase?.auth.signOut()
    setSession(null)
  }

  const updateLocalModel = (ref, patch) => {
    setModels((prev) => prev.map((m) => (m.ref === ref ? { ...m, ...patch } : m)))
  }

  const handleCopyAdLink = async (ref) => {
    const url = `${window.location.origin}/product/${encodeURIComponent(ref)}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedRef(ref)
      setTimeout(() => setCopiedRef(''), 1800)
    } catch {
      setStatusMsg(`الرابط: ${url}`)
    }
  }

  const handleUploadFiles = async (ref, fileList) => {
    const files = Array.from(fileList || [])
    if (!files.length) return
    setUploadingRef(ref)
    setStatusMsg('')
    try {
      const uploadedUrls = []
      for (const file of files) {
        const { blob, ext } = await compressImageToWebP(file)
        const url = await uploadProductImage(ref, blob, ext)
        uploadedUrls.push(url)
      }
      const target = models.find((m) => m.ref === ref)
      const nextImages = [...(target?.images || []), ...uploadedUrls]
      updateLocalModel(ref, { images: nextImages })
      setStatusMsg(`ترفعت ${uploadedUrls.length} صورة للموديل #${ref}، اضغط حفظ باش تتثبّت`)
    } catch (err) {
      setStatusMsg(err?.message || 'ما نجحش رفع الصور')
    } finally {
      setUploadingRef('')
    }
  }

  const handleSave = async (m) => {
    setSavingRef(m.ref)
    setStatusMsg('')
    try {
      const sizes = m.sizesText
        .split(/[,،]/)
        .map((s) => s.trim())
        .filter(Boolean)
      const colors = m.colorsText
        .split(/[,،]/)
        .map((s) => s.trim())
        .filter(Boolean)
      await saveProductMedia({
        model_ref: m.ref,
        images: m.images || [],
        sizes: sizes.length ? sizes : ['S', 'M', 'L', 'XL', 'XXL'],
        colors,
        description: m.description || '',
        is_published: m.is_published !== false,
      })
      setStatusMsg(`تحفظ الموديل #${m.ref} بنجاح`)
    } catch (err) {
      setStatusMsg(err?.message || 'ما قدرناش نحفظو التغييرات')
    } finally {
      setSavingRef('')
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="max-w-lg mx-auto px-4 py-10">
        <div className="card-luxury p-6 space-y-3 text-center">
          <Lock className="w-10 h-10 text-[var(--color-accent)] mx-auto" />
          <h1 className="font-display text-2xl font-bold text-[var(--color-brand)]">
            لوحة صاحب المحل
          </h1>
          <p className="text-xs sm:text-sm text-[var(--color-muted)] leading-relaxed">
            باش تفعل تسجيل الدخول ورفع الصور، زيد قيم <span dir="ltr">VITE_SUPABASE_URL</span> و{' '}
            <span dir="ltr">VITE_SUPABASE_ANON_KEY</span> في ملف <span dir="ltr">.env</span> وشغّل{' '}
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
            <div className="w-11 h-11 rounded-2xl bg-[var(--color-brand-soft)] text-[var(--color-brand)] flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-[var(--color-brand)]">
                دخول صاحب المحل
              </h1>
              <p className="text-xs text-[var(--color-muted)]">
                إدارة صور وتفاصيل الموديلات وروابط السبونسور
              </p>
            </div>
          </div>

          <label className="block">
            <span className="text-xs font-bold text-[var(--color-muted)]">الإيميل</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@dareldjellaba.dz"
              className="w-full h-11 mt-1 px-3.5 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-line-strong)] text-sm font-bold focus:outline-none focus:border-[var(--color-brand)]"
              dir="ltr"
            />
          </label>

          <label className="block">
            <span className="text-xs font-bold text-[var(--color-muted)]">المودباس</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 mt-1 px-3.5 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-line-strong)] text-sm font-bold focus:outline-none focus:border-[var(--color-brand)]"
              dir="ltr"
            />
          </label>

          {authError && (
            <div className="p-3 rounded-xl bg-[var(--color-danger-soft)] text-[var(--color-danger)] text-xs font-bold">
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={authLoading}
            className="w-full h-12 rounded-xl bg-[var(--color-brand)] hover:bg-[var(--color-brand-dark)] text-white text-sm font-extrabold flex items-center justify-center gap-2 btn-press"
          >
            {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>دخول</span>
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--color-brand)]">
            لوحة صاحب المحل، إدارة الموديلات
          </h1>
          <p className="text-xs sm:text-sm text-[var(--color-muted)]">
            نظم صور الموديلات، الأسعار، المقاسات وانسخ رابط السبونسور في كليك واحد
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="h-10 px-4 rounded-xl bg-[var(--color-brand-soft)] text-[var(--color-brand)] text-xs font-extrabold flex items-center gap-1.5 btn-press"
        >
          <LogOut className="w-4 h-4" />
          <span>خروج</span>
        </button>
      </div>

      {/* Quick KPI Summary for Store Owner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'كامل الموديلات', value: stats.total, tone: 'text-[var(--color-brand)]' },
          { label: 'منشورة في الموقع', value: stats.published, tone: 'text-[var(--color-success)]' },
          { label: 'ستوك قليل (≤ 5)', value: stats.lowStock, tone: 'text-[var(--color-accent-dark)]' },
          { label: 'خلاص الستوك', value: stats.soldOut, tone: 'text-[var(--color-danger)]' },
        ].map((item) => (
          <div key={item.label} className="card-luxury p-3.5 text-center space-y-1">
            <div className={`text-2xl font-extrabold tabular-nums ${item.tone}`}>{item.value}</div>
            <div className="text-xs font-bold text-[var(--color-muted)]">{item.label}</div>
          </div>
        ))}
      </div>

      {/* Search & Status Filters */}
      <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--color-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="حوس برقم الموديل ولا الاسم..."
            className="w-full h-10 pr-10 pl-3 rounded-xl bg-white border border-[var(--color-line-strong)] text-sm font-semibold focus:outline-none focus:border-[var(--color-brand)]"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-0.5">
          {[
            { id: 'all', label: 'الكل' },
            { id: 'published', label: 'منشور' },
            { id: 'hidden', label: 'مخفي' },
            { id: 'low', label: 'ستوك قليل' },
            { id: 'out', label: 'خلاص' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`shrink-0 h-9 px-3.5 rounded-full text-xs font-bold border btn-press ${
                filter === tab.id
                  ? 'bg-[var(--color-brand)] text-white border-[var(--color-brand)]'
                  : 'bg-white text-[var(--color-muted)] border-[var(--color-line-strong)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-3 rounded-2xl bg-[var(--color-success-soft)] text-[var(--color-success)] text-xs font-extrabold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {loadingModels ? (
        <div className="card-luxury p-8 text-center text-sm font-bold text-[var(--color-muted)]">
          رانا نحمّلو الموديلات...
        </div>
      ) : filteredModels.length === 0 ? (
        <div className="card-luxury p-8 text-center text-sm font-bold text-[var(--color-muted)]">
          ما كانش موديلات مطابقة للبحث.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredModels.map((m) => (
            <div key={m.ref} className="card-luxury p-4 sm:p-5 space-y-3.5">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="px-2.5 py-0.5 rounded-lg bg-[var(--color-brand)] text-white text-xs font-extrabold tabular-nums"
                      dir="ltr"
                    >
                      #{m.ref}
                    </span>
                    <span className="text-sm sm:text-base font-extrabold text-[var(--color-ink)]">
                      {m.name}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--color-muted)] mt-1">
                    السومة:{' '}
                    <strong className="text-[var(--color-brand)] tabular-nums" dir="ltr">
                      {formatDZD(m.salePrice)}
                    </strong>{' '}
                   ، الباقي في الستوك: <strong className="tabular-nums">{m.availableQty}</strong>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyAdLink(m.ref)}
                    className="h-9 px-3 rounded-xl bg-[var(--color-gold-soft)] text-[var(--color-amber-ink)] text-xs font-bold flex items-center gap-1.5 btn-press"
                    title="نسخ رابط الموديل للسبونسور"
                  >
                    {copiedRef === m.ref ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>تنسخ!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>رابط السبونسور</span>
                      </>
                    )}
                  </button>

                  <a
                    href={`/product/${encodeURIComponent(m.ref)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-9 h-9 rounded-xl border border-[var(--color-line-strong)] text-[var(--color-brand)] flex items-center justify-center btn-press"
                    title="شوف الصفحة"
                    aria-label="شوف صفحة الموديل"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>

                  <button
                    type="button"
                    onClick={() =>
                      updateLocalModel(m.ref, { is_published: m.is_published === false })
                    }
                    className={`h-9 px-3 rounded-xl text-xs font-extrabold flex items-center gap-1 btn-press ${
                      m.is_published === false
                        ? 'bg-[var(--color-danger-soft)] text-[var(--color-danger)]'
                        : 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
                    }`}
                  >
                    {m.is_published === false ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                    <span>{m.is_published === false ? 'مخفي' : 'منشور'}</span>
                  </button>
                </div>
              </div>

              {/* Images */}
              <div className="flex items-center gap-2.5 flex-wrap">
                {(m.images || []).map((url, idx) => (
                  <div
                    key={url + idx}
                    className="relative w-20 h-24 rounded-xl overflow-hidden border border-[var(--color-line-strong)]"
                  >
                    <img src={url} alt="" className="w-full h-full object-cover object-top" />
                    <div className="absolute top-1 left-1 flex gap-1">
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...m.images]
                            ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
                            updateLocalModel(m.ref, { images: next })
                          }}
                          className="w-6 h-6 rounded-full bg-white/90 text-[var(--color-brand)] flex items-center justify-center shadow"
                          title="قدّم الصورة"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          updateLocalModel(m.ref, {
                            images: m.images.filter((_, i) => i !== idx),
                          })
                        }
                        className="w-6 h-6 rounded-full bg-[var(--color-danger)] text-white flex items-center justify-center shadow"
                        title="حذف الصورة"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}

                <label className="w-20 h-24 rounded-xl border-2 border-dashed border-[var(--color-brand)]/30 flex flex-col items-center justify-center gap-1 text-[11px] font-bold text-[var(--color-brand)] cursor-pointer hover:bg-[var(--color-surface-warm)]">
                  {uploadingRef === m.ref ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <Upload className="w-5 h-5" />
                      <span>زيد صور</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handleUploadFiles(m.ref, e.target.files)}
                  />
                </label>
              </div>

              <div className="space-y-2.5">
                <label className="block">
                  <span className="text-xs font-bold text-[var(--color-muted)]">
                    المقاسات (مفصولة بفاصلة)
                  </span>
                  <input
                    value={m.sizesText}
                    onChange={(e) => updateLocalModel(m.ref, { sizesText: e.target.value })}
                    className="w-full h-10 mt-1 px-3 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-line-strong)] text-xs font-bold"
                    dir="ltr"
                  />
                </label>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--color-muted)]">
                      الألوان المتوفرة (يبان اللون الفعلي لي تخيرو)
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_COLORS.slice(0, 12).map((preset) => {
                      const currentList = m.colorsText
                        .split(/[,،]/)
                        .map((s) => s.trim())
                        .filter(Boolean)
                      const isOn = currentList.some(
                        (c) => getColorDisplayName(c) === preset.name
                      )
                      const light = isLightHex(preset.hex)
                      return (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => {
                            const nextList = isOn
                              ? currentList.filter(
                                  (c) => getColorDisplayName(c) !== preset.name
                                )
                              : [...currentList, preset.name]
                            updateLocalModel(m.ref, { colorsText: nextList.join('، ') })
                          }}
                          className="h-8 px-2.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1.5 btn-press"
                          style={
                            isOn
                              ? {
                                  backgroundColor: preset.hex,
                                  borderColor: light ? '#5B1633' : preset.hex,
                                  color: light ? '#1C1518' : '#FFFFFF',
                                }
                              : {
                                  backgroundColor: '#FFFFFF',
                                  borderColor: '#D4C8BC',
                                  color: '#1C1518',
                                }
                          }
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0 inline-flex items-center justify-center"
                            style={{
                              backgroundColor:
                                isOn && !light ? 'rgba(255,255,255,0.22)' : preset.hex,
                              border: light
                                ? '1px solid #C8BEB4'
                                : isOn
                                ? '1px solid rgba(255,255,255,0.5)'
                                : '1px solid rgba(0,0,0,0.12)',
                            }}
                          >
                            {isOn && (
                              <Check
                                className="w-2.5 h-2.5"
                                style={{ color: light ? '#1C1518' : '#FFFFFF' }}
                              />
                            )}
                          </span>
                          <span>{preset.name}</span>
                        </button>
                      )
                    })}
                  </div>
                  <input
                    value={m.colorsText}
                    onChange={(e) => updateLocalModel(m.ref, { colorsText: e.target.value })}
                    placeholder="أو اكتب لون مخصص (مثال: برغندي، أسود، بيج)"
                    className="w-full h-10 px-3 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-line-strong)] text-xs font-bold"
                  />
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-bold text-[var(--color-muted)]">وصف الموديل</span>
                <textarea
                  rows={2}
                  value={m.description || ''}
                  onChange={(e) => updateLocalModel(m.ref, { description: e.target.value })}
                  placeholder="وصف القماش والتفاصيل..."
                  className="w-full mt-1 p-3 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-line-strong)] text-xs font-bold"
                />
              </label>

              <button
                type="button"
                disabled={savingRef === m.ref}
                onClick={() => handleSave(m)}
                className="h-10 px-5 rounded-xl bg-[var(--color-brand)] hover:bg-[var(--color-brand-dark)] text-white text-xs font-extrabold flex items-center gap-1.5 btn-press"
              >
                {savingRef === m.ref ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>حفظ التغييرات</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
