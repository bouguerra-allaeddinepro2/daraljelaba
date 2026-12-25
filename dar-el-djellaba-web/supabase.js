import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = String(import.meta.env.VITE_SUPABASE_URL || '').trim()
const SUPABASE_ANON_KEY = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()
export const STORE_ID = String(import.meta.env.VITE_STORE_ID || 'dar-djellaba-bba').trim()

export const isSupabaseConfigured = Boolean(
  SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_URL.includes('YOUR_PROJECT_ID') &&
    !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE')
)

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null

// بيانات معاينة محلية تظهر فقط عند غياب .env لتجربة التصميم قبل الربط الحي
export const DEMO_CATALOG = [
  {
    id: 'model-6401',
    ref: '6401',
    name: 'جلابة كريب ملكي مطروزة',
    fabric: 'كريب ملكي',
    salePrice: 6000,
    availableQty: 7,
    images: [],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['برغندي', 'أسود', 'أخضر ملكي'],
    description: 'جلابة أنيقة بقماش كريب ملكي أصلي مع سفيفة يدوية متقنة ومناسبة للخرجات والمناسبات.',
    is_published: true,
  },
  {
    id: 'model-6658',
    ref: '6658',
    name: 'جلابة كشمير شتوي فاخر',
    fabric: 'كشمير',
    salePrice: 8000,
    availableQty: 5,
    images: [],
    sizes: ['M', 'L', 'XL', 'XXL'],
    colors: ['بيج', 'بني داكن', 'أسود'],
    description: 'كشمير دافئ وناعم بقصّة عصرية مريحة وجودة خياطة عالية.',
    is_published: true,
  },
  {
    id: 'model-6512',
    ref: '6512',
    name: 'جلابة قطيفة مناسبات',
    fabric: 'قطيفة',
    salePrice: 7000,
    availableQty: 8,
    images: [],
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['عنابي', 'أزرق ليلي'],
    description: 'قطيفة فاخرة بتفاصيل ذهبية راقية تمنحك إطلالة مميزة في المناسبات.',
    is_published: true,
  },
  {
    id: 'model-6104',
    ref: '6104',
    name: 'جلابة نايلي خفيفة',
    fabric: 'نايلي',
    salePrice: 5500,
    availableQty: 13,
    images: [],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['أبيض عاجي', 'وردي ناعم'],
    description: 'قماش خفيف ومريح للاستعمال اليومي مع لمسة تقليدية أنيقة.',
    is_published: true,
  },
]

export async function fetchPublicCatalog({ includeUnpublished = false } = {}) {
  if (!supabase) {
    return { items: DEMO_CATALOG, demo: true }
  }

  const { data, error } = await supabase.rpc('get_public_catalog', {
    p_store_id: STORE_ID,
    p_include_unpublished: includeUnpublished,
  })

  if (error) {
    throw new Error(error.message || 'تعذّر تحميل الكتالوج من Supabase')
  }

  return { items: data || [], demo: false }
}

export async function submitWebOrder(payload) {
  if (!supabase) {
    const orderId = `demo-${Date.now()}`
    return {
      ok: true,
      demo: true,
      orderId,
      modelRef: payload.modelRef,
      modelName: payload.modelName,
      salePrice: payload.salePrice,
      deliveryFee: payload.deliveryFee,
      codTotal: Number(payload.salePrice) + Number(payload.deliveryFee),
      wilayaCode: payload.wilayaCode,
      wilayaName: payload.wilayaName,
      deliveryType: payload.deliveryType,
      status: 'new',
    }
  }

  const { data, error } = await supabase.rpc('submit_web_order', {
    p_store_id: STORE_ID,
    p_customer_name: payload.customerName,
    p_phone: payload.phone,
    p_phone2: payload.phone2 || '',
    p_wilaya_code: payload.wilayaCode,
    p_wilaya_name: payload.wilayaName,
    p_commune: payload.commune || '',
    p_address: payload.address || '',
    p_model_ref: payload.modelRef,
    p_size: payload.size || '',
    p_color: payload.color || '',
    p_delivery_type: payload.deliveryType,
    p_delivery_fee: Number(payload.deliveryFee) || 0,
    p_return_fee: Number(payload.returnFee) || 50,
  })

  if (error) {
    throw new Error(error.message || 'تعذّر إرسال الطلبية، حاولي مرة أخرى')
  }

  return data
}

export async function uploadProductImage(modelRef, blob, ext = 'webp') {
  if (!supabase) throw new Error('Supabase غير مهيأ')
  const filePath = `${modelRef}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`
  const { error } = await supabase.storage
    .from('product-images')
    .upload(filePath, blob, {
      contentType: ext === 'webp' ? 'image/webp' : 'image/jpeg',
      cacheControl: '31536000',
      upsert: false,
    })
  if (error) throw new Error(error.message || 'فشل رفع الصورة')

  const { data } = supabase.storage.from('product-images').getPublicUrl(filePath)
  return data.publicUrl
}

export async function saveProductMedia(media) {
  if (!supabase) throw new Error('Supabase غير مهيأ')
  const { error } = await supabase.from('web_product_media').upsert(
    {
      model_ref: media.model_ref,
      images: media.images || [],
      sizes: media.sizes || ['S', 'M', 'L', 'XL', 'XXL'],
      colors: media.colors || [],
      description: media.description || '',
      is_published: media.is_published !== false,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'model_ref' }
  )
  if (error) throw new Error(error.message || 'فشل حفظ بيانات الموديل')
}
