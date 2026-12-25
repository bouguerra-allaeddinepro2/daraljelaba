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
      setStatusMsg(err?.message || 'تعذّر تحميل الموديلات')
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
      setStatusMsg(`تم رفع ${uploadedUrls.length} صورة للموديل #${ref} — اضغطي حفظ للاعتماد`)
    } catch (err) {
      setStatusMsg(err?.message || 'فشل رفع الصور')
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
      setStatusMsg(`تم حفظ الموديل #${m.ref} بنجاح`)
    } catch (err) {
      setStatusMsg(err?.message || 'فشل الحفظ')
    } finally {
      setSavingRef('')
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="max-w-lg mx-auto px-4 py-10">
        <div className="card-luxury p-6 space-y-3 text-center">
          <Lock className="w-10 h-10 text-[#b8860b] mx-auto" />
          <h1 className="text-lg font-extrabold text-[#6b1d45]">إدارة صور المنتجات</h1>
          <p className="text-xs text-[#6c5a65] leading-relaxed">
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
            <div className="w-11 h-11 rounded-2xl bg-[#f5e6ee] text-[#6b1d45] flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-[#6b1d45]">دخول المدير — إدارة الصور</h1>
              <p className="text-[11px] text-[#6c5a65]">استخدمي حساب المدير المسجّل في Supabase Auth</p>
            </div>
          </div>

          <label className="block">
            <span className="text-xs font-bold text-[#6c5a65]">البريد الإلكتروني</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@dareldjellaba.dz"
              className="w-full h-11 mt-1 px-3.5 rounded-xl bg-[#f8f5f7] border border-[#6b1d45]/15 text-sm font-bold"
              dir="ltr"
            />
          </label>

          <label className="block">
            <span className="text-xs font-bold text-[#6c5a65]">كلمة المرور</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 mt-1 px-3.5 rounded-xl bg-[#f8f5f7] border border-[#6b1d45]/15 text-sm font-bold"
              dir="ltr"
            />
          </label>

          {authError && (
            <div className="p-3 rounded-xl bg-[#ffe4e6] text-[#be123c] text-xs font-bold">
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={authLoading}
            className="w-full h-12 rounded-2xl bg-[#6b1d45] text-white text-sm font-extrabold flex items-center justify-center gap-2 btn-press"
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
          <h1 className="text-lg font-extrabold text-[#6b1d45]">إدارة صور وتفاصيل الموديلات</h1>
          <p className="text-xs text-[#6c5a65]">تُضغط الصور تلقائياً إلى WebP لسرعة التصفح</p>
        </div>
        <button
          onClick={handleLogout}
          className="h-10 px-4 rounded-xl bg-[#f5e6ee] text-[#6b1d45] text-xs font-extrabold flex items-center gap-1.5 btn-press"
        >
          <LogOut className="w-4 h-4" />
          <span>خروج</span>
        </button>
      </div>

      {statusMsg && (
        <div className="px-4 py-3 rounded-2xl bg-[#dcfce7] text-[#15803d] text-xs font-extrabold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {loadingModels ? (
        <div className="card-luxury p-8 text-center text-sm font-bold text-[#6c5a65]">
          جاري تحميل الموديلات...
        </div>
      ) : (
        <div className="space-y-4">
          {models.map((m) => (
            <div key={m.ref} className="card-luxury p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-[#6b1d45] text-white text-xs font-extrabold" dir="ltr">
                      #{m.ref}
                    </span>
                    <span className="text-sm font-extrabold text-[#24171f]">{m.name}</span>
                  </div>
                  <div className="text-xs text-[#6c5a65] mt-1">
                    السعر: <strong className="text-[#b8860b]">{formatDZD(m.salePrice)}</strong> • المتبقي: {m.availableQty}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => updateLocalModel(m.ref, { is_published: m.is_published === false })}
                  className={`h-9 px-3 rounded-xl text-xs font-extrabold flex items-center gap-1 btn-press ${
                    m.is_published === false
                      ? 'bg-[#ffe4e6] text-[#be123c]'
                      : 'bg-[#dcfce7] text-[#15803d]'
                  }`}
                >
                  {m.is_published === false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{m.is_published === false ? 'مخفي' : 'منشور'}</span>
                </button>
              </div>

              {/* Images */}
              <div className="flex items-center gap-2 flex-wrap">
                {(m.images || []).map((url, idx) => (
                  <div key={url + idx} className="relative w-20 h-24 rounded-xl overflow-hidden border border-[#6b1d45]/15">
                    <img src={url} alt="" className="w-full h-full object-cover" />
                    <div className="absolute top-1 left-1 flex gap-1">
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...m.images]
                            ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
                            updateLocalModel(m.ref, { images: next })
                          }}
                          className="w-6 h-6 rounded-full bg-white/90 text-[#6b1d45] flex items-center justify-center shadow"
                          title="تقديم الصورة"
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
                        className="w-6 h-6 rounded-full bg-[#be123c] text-white flex items-center justify-center shadow"
                        title="حذف الصورة"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}

                <label className="w-20 h-24 rounded-xl border-2 border-dashed border-[#6b1d45]/25 flex flex-col items-center justify-center gap-1 text-[10px] font-bold text-[#6b1d45] cursor-pointer hover:bg-[#f8f5f7]">
                  {uploadingRef === m.ref ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <Upload className="w-5 h-5" />
                      <span>رفع صور</span>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="text-[11px] font-bold text-[#6c5a65]">المقاسات (مفصولة بفاصلة)</span>
                  <input
                    value={m.sizesText}
                    onChange={(e) => updateLocalModel(m.ref, { sizesText: e.target.value })}
                    className="w-full h-10 mt-1 px-3 rounded-xl bg-[#f8f5f7] border border-[#6b1d45]/15 text-xs font-bold"
                    dir="ltr"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-bold text-[#6c5a65]">الألوان (اختياري، مفصولة بفاصلة)</span>
                  <input
                    value={m.colorsText}
                    onChange={(e) => updateLocalModel(m.ref, { colorsText: e.target.value })}
                    placeholder="برغندي، أسود، بيج"
                    className="w-full h-10 mt-1 px-3 rounded-xl bg-[#f8f5f7] border border-[#6b1d45]/15 text-xs font-bold"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-[11px] font-bold text-[#6c5a65]">وصف الموديل</span>
                <textarea
                  rows={2}
                  value={m.description || ''}
                  onChange={(e) => updateLocalModel(m.ref, { description: e.target.value })}
                  placeholder="وصف القماش والتفاصيل..."
                  className="w-full mt-1 p-3 rounded-xl bg-[#f8f5f7] border border-[#6b1d45]/15 text-xs font-bold"
                />
              </label>

              <button
                type="button"
                disabled={savingRef === m.ref}
                onClick={() => handleSave(m)}
                className="h-10 px-5 rounded-xl bg-[#b8860b] text-white text-xs font-extrabold flex items-center gap-1.5 btn-press"
              >
                {savingRef === m.ref ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>حفظ التغييرات</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
