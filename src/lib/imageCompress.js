// ضغط صور المنتجات قبل الرفع إلى Supabase Storage بصيغة WebP سريعة على شبكات 4G
export async function compressImageToWebP(file, { maxWidth = 1080, quality = 0.82 } = {}) {
  const bitmapUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = reject
      el.src = bitmapUrl
    })

    const scale = img.width > maxWidth ? maxWidth / img.width : 1
    const width = Math.max(1, Math.round(img.width * scale))
    const height = Math.max(1, Math.round(img.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0, width, height)

    const blob = await new Promise((resolve) => {
      canvas.toBlob(
        (b) => {
          if (b) return resolve(b)
          canvas.toBlob((fb) => resolve(fb), 'image/jpeg', quality)
        },
        'image/webp',
        quality
      )
    })

    if (!blob) throw new Error('فشل ضغط الصورة')
    const ext = blob.type === 'image/webp' ? 'webp' : 'jpg'
    return { blob, ext, width, height }
  } finally {
    URL.revokeObjectURL(bitmapUrl)
  }
}
