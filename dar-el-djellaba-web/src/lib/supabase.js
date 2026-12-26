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

// صور معاينة SVG خفيفة (تُستعمل فقط في وضع المعاينة المحلية عند غياب .env لتجربة تبديل الألوان)
function makeDemoSvg(bgHex, accentHex, label, refCode) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${bgHex}"/>
        <stop offset="100%" stop-color="#1f1219"/>
      </linearGradient>
    </defs>
    <rect width="600" height="800" fill="url(#g)"/>
    <path d="M180 180 C180 90 300 50 300 50 C300 50 420 90 420 180 L420 650 C420 710 300 750 300 750 C300 750 180 710 180 650 Z" fill="none" stroke="${accentHex}" stroke-opacity="0.35" stroke-width="4"/>
    <path d="M235 230 L300 285 L365 230 L395 470 L300 510 L205 470 Z" fill="none" stroke="${accentHex}" stroke-opacity="0.7" stroke-width="3.5"/>
    <line x1="300" y1="285" x2="300" y2="495" stroke="${accentHex}" stroke-opacity="0.8" stroke-width="3"/>
    <circle cx="300" cy="340" r="6" fill="${accentHex}"/>
    <circle cx="300" cy="380" r="6" fill="${accentHex}"/>
    <circle cx="300" cy="420" r="6" fill="${accentHex}"/>
    <text x="300" y="600" text-anchor="middle" fill="#fef3c7" font-family="Cairo, sans-serif" font-size="34" font-weight="700">دار الجلابة</text>
    <text x="300" y="650" text-anchor="middle" fill="#ffffff" fill-opacity="0.85" font-family="Cairo, sans-serif" font-size="24" font-weight="600">${label}</text>
    <text x="300" y="695" text-anchor="middle" fill="${accentHex}" font-family="sans-serif" font-size="20" font-weight="700">#${refCode}</text>
  </svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

const D6401_BURGUNDY = makeDemoSvg('#6b1d45', '#f5d78e', 'برغندي ملكي', '6401')
const D6401_BLACK = makeDemoSvg('#262626', '#f5d78e', 'أسود فاخر', '6401')
const D6401_GREEN = makeDemoSvg('#0f5132', '#f5d78e', 'أخضر ملكي', '6401')

const D6658_BEIGE = makeDemoSvg('#8d7453', '#fef3c7', 'بيج دافئ', '6658')
const D6658_BROWN = makeDemoSvg('#523426', '#f5d78e', 'بني داكن', '6658')

const D6512_BURGUNDY = makeDemoSvg('#7a1c30', '#fbbf24', 'عنابي', '6512')
const D6512_NAVY = makeDemoSvg('#172554', '#f5d78e', 'أزرق ليلي', '6512')

const D6104_IVORY = makeDemoSvg('#8a7f70', '#ffffff', 'أبيض عاجي', '6104')
const D6104_PINK = makeDemoSvg('#9e5d66', '#fef3c7', 'وردي ناعم', '6104')

// بيانات معاينة محلية تظهر فقط عند غياب .env لتجربة التصميم وتبديل الألوان قبل الربط الحي
export const DEMO_CATALOG = [
  {
    id: 'model-6401',
    ref: '6401',
    name: 'جلابة كريب ملكي مطروزة',
    fabric: 'كريب ملكي',
    salePrice: 6000,
    availableQty: 7,
    images: [D6401_BURGUNDY, D6401_BLACK, D6401_GREEN],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['عنابي', 'أسود', 'أخضر ملكي'],
    color_images: {
      'عنابي': D6401_BURGUNDY,
      'أسود': D6401_BLACK,
      'أخضر ملكي': D6401_GREEN,
    },
    out_of_stock_colors: [],
    color_variants: [
      {
        name: 'عنابي',
        hex: '#6b1d45',
        images: [D6401_BURGUNDY],
        sizes: ['S', 'M', 'L', 'XL'],
        stock: 4,
      },
      {
        name: 'أسود',
        hex: '#1c1917',
        images: [D6401_BLACK],
        sizes: ['M', 'L', 'XXL'],
        stock: 2,
      },
      {
        name: 'أخضر ملكي',
        hex: '#0f5132',
        images: [D6401_GREEN],
        sizes: ['S', 'XL'],
        stock: 1,
      },
    ],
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
    images: [D6658_BEIGE, D6658_BROWN],
    sizes: ['M', 'L', 'XL', 'XXL'],
    colors: ['بيج', 'بني داكن', 'أسود'],
    color_images: {
      'بيج': D6658_BEIGE,
      'بني داكن': D6658_BROWN,
    },
    out_of_stock_colors: ['أسود'],
    color_variants: [
      {
        name: 'بيج',
        hex: '#d6c3a5',
        images: [D6658_BEIGE],
        sizes: ['M', 'L', 'XL'],
        stock: 3,
      },
      {
        name: 'بني داكن',
        hex: '#4a2c18',
        images: [D6658_BROWN],
        sizes: ['L', 'XL', 'XXL'],
        stock: 2,
      },
      {
        name: 'أسود',
        hex: '#1c1917',
        images: [],
        sizes: [],
        stock: 0,
      },
    ],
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
    images: [D6512_BURGUNDY, D6512_NAVY],
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['عنابي', 'أزرق ليلي'],
    color_images: {
      'عنابي': D6512_BURGUNDY,
      'أزرق ليلي': D6512_NAVY,
    },
    out_of_stock_colors: [],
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
    images: [D6104_IVORY, D6104_PINK],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['أبيض عاجي', 'وردي ناعم'],
    color_images: {
      'أبيض عاجي': D6104_IVORY,
      'وردي ناعم': D6104_PINK,
    },
    out_of_stock_colors: [],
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

  const items = (data || []).map((item) => ({
    ...item,
    color_images: item?.color_images && typeof item.color_images === 'object' ? item.color_images : {},
    out_of_stock_colors: Array.isArray(item?.out_of_stock_colors) ? item.out_of_stock_colors : [],
    color_variants: Array.isArray(item?.color_variants) ? item.color_variants : [],
  }))

  return { items, demo: false }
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
    throw new Error(error.message || 'تعذّر إرسال الطلبية، عاودي المحاولة')
  }

  return data
}

export async function uploadProductImage(modelRef, blob, ext = 'webp') {
  if (!supabase) throw new Error('Supabase غير مهيأ')
  const cleanRef = String(modelRef || 'model')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
  const filePath = `models/${cleanRef}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`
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
  const basePayload = {
    model_ref: media.model_ref,
    images: media.images || [],
    sizes: media.sizes || ['S', 'M', 'L', 'XL', 'XXL'],
    colors: media.colors || [],
    description: media.description || '',
    is_published: media.is_published !== false,
    updated_at: new Date().toISOString(),
  }

  const colorImagesObj =
    media.color_images && typeof media.color_images === 'object' ? media.color_images : {}
  const outOfStockArr = Array.isArray(media.out_of_stock_colors) ? media.out_of_stock_colors : []
  const colorVariantsArr = Array.isArray(media.color_variants) ? media.color_variants : []

  // Try full payload (color_variants + color_images + out_of_stock_colors)
  let { error } = await supabase
    .from('web_product_media')
    .upsert(
      {
        ...basePayload,
        color_images: colorImagesObj,
        out_of_stock_colors: outOfStockArr,
        color_variants: colorVariantsArr,
      },
      { onConflict: 'model_ref' }
    )
  if (!error) return

  // Try without color_variants
  if (String(error.message || '').includes('color_variants')) {
    const r1 = await supabase
      .from('web_product_media')
      .upsert(
        {
          ...basePayload,
          color_images: colorImagesObj,
          out_of_stock_colors: outOfStockArr,
        },
        { onConflict: 'model_ref' }
      )
    error = r1.error
    if (!error) return
  }

  // Try with color_images only
  if (String(error?.message || '').includes('out_of_stock_colors')) {
    const r2 = await supabase
      .from('web_product_media')
      .upsert({ ...basePayload, color_images: colorImagesObj }, { onConflict: 'model_ref' })
    error = r2.error
    if (!error) return
  }

  // Final backward-compatible fallback
  if (
    String(error?.message || '').includes('color_images') ||
    String(error?.message || '').includes('out_of_stock_colors') ||
    String(error?.message || '').includes('color_variants')
  ) {
    const r3 = await supabase
      .from('web_product_media')
      .upsert(basePayload, { onConflict: 'model_ref' })
    if (!r3.error) return
    throw new Error(r3.error.message || 'فشل حفظ بيانات الموديل')
  }

  throw new Error(error.message || 'فشل حفظ بيانات الموديل')
}
