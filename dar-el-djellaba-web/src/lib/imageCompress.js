// ضغط صور المنتجات تلقائياً قبل الرفع إلى Supabase Storage:
// - يستخدم createImageBitmap + Web Worker مع OffscreenCanvas حتى لا تتجمد الشاشة
// - مع fallback سلس إلى Canvas العادي عند عدم دعم OffscreenCanvas أو WebP
// - يصغّر البعد الأكبر إلى 1080px، صيغة WebP بجودة 0.82 (أو JPEG عند عدم الدعم)
// - يزيل بيانات EXIF تلقائياً مع الحفاظ على اتجاه الصورة الصحيح
// - يرفض أي ملف غير صورة ويرجع الحجم قبل وبعد الضغط

export function formatBytes(bytes) {
  const n = Number(bytes) || 0
  if (n >= 1024 * 1024) {
    return `${(n / (1024 * 1024)).toFixed(1)}MB`
  }
  return `${Math.max(1, Math.round(n / 1024))}KB`
}

function isImageFile(file) {
  if (!file || typeof file !== 'object') return false
  const mime = String(file.type || '').toLowerCase()
  return mime.startsWith('image/')
}

function computeTargetSize(srcW, srcH, maxSize) {
  const largest = Math.max(srcW, srcH)
  const scale = largest > maxSize ? maxSize / largest : 1
  return {
    width: Math.max(1, Math.round(srcW * scale)),
    height: Math.max(1, Math.round(srcH * scale)),
  }
}

async function compressInWorker(file, maxSize, quality) {
  const workerSource = `
    self.onmessage = async (ev) => {
      const { file, maxSize, quality } = ev.data || {};
      let bitmap = null;
      try {
        try {
          bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
        } catch {
          bitmap = await createImageBitmap(file);
        }
        const largest = Math.max(bitmap.width, bitmap.height);
        const scale = largest > maxSize ? maxSize / largest : 1;
        const width = Math.max(1, Math.round(bitmap.width * scale));
        const height = Math.max(1, Math.round(bitmap.height * scale));
        const canvas = new OffscreenCanvas(width, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('NO_2D_CTX');
        ctx.drawImage(bitmap, 0, 0, width, height);
        let blob = null;
        try {
          const candidate = await canvas.convertToBlob({ type: 'image/webp', quality });
          if (candidate && candidate.type === 'image/webp') blob = candidate;
        } catch {}
        if (!blob) {
          blob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
        }
        self.postMessage({ ok: true, blob, width, height });
      } catch (err) {
        self.postMessage({ ok: false, error: err && err.message ? err.message : 'WORKER_FAIL' });
      } finally {
        if (bitmap && typeof bitmap.close === 'function') bitmap.close();
      }
    };
  `
  const workerBlobUrl = URL.createObjectURL(new Blob([workerSource], { type: 'application/javascript' }))
  const worker = new Worker(workerBlobUrl)
  try {
    return await new Promise((resolve, reject) => {
      worker.onmessage = (ev) => {
        if (ev.data?.ok && ev.data?.blob) {
          resolve({ blob: ev.data.blob, width: ev.data.width, height: ev.data.height })
        } else {
          reject(new Error(ev.data?.error || 'WORKER_FAIL'))
        }
      }
      worker.onerror = () => reject(new Error('WORKER_ERROR'))
      worker.postMessage({ file, maxSize, quality })
    })
  } finally {
    worker.terminate()
    URL.revokeObjectURL(workerBlobUrl)
  }
}

async function compressOnMainThread(file, maxSize, quality) {
  let source = null
  let objectUrl = null
  let srcW = 0
  let srcH = 0
  try {
    if (typeof createImageBitmap === 'function') {
      try {
        source = await createImageBitmap(file, { imageOrientation: 'from-image' })
      } catch {
        source = await createImageBitmap(file)
      }
      srcW = source.width
      srcH = source.height
    } else {
      objectUrl = URL.createObjectURL(file)
      source = await new Promise((resolve, reject) => {
        const el = new Image()
        el.onload = () => resolve(el)
        el.onerror = () => reject(new Error('تعذّر قراءة الصورة'))
        el.src = objectUrl
      })
      srcW = source.naturalWidth || source.width
      srcH = source.naturalHeight || source.height
    }

    const { width, height } = computeTargetSize(srcW, srcH, maxSize)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('فشل تهيئة Canvas لضغط الصورة')
    ctx.drawImage(source, 0, 0, width, height)

    const blob = await new Promise((resolve) => {
      canvas.toBlob(
        (b) => {
          if (b && b.type === 'image/webp') return resolve(b)
          canvas.toBlob((fb) => resolve(fb), 'image/jpeg', quality)
        },
        'image/webp',
        quality
      )
    })

    if (!blob) throw new Error('فشل ضغط الصورة')
    return { blob, width, height }
  } finally {
    if (source && typeof source.close === 'function') source.close()
    if (objectUrl) URL.revokeObjectURL(objectUrl)
  }
}

export async function compressImageToWebP(
  file,
  { maxSize = 1080, maxWidth, quality = 0.82 } = {}
) {
  if (!isImageFile(file)) {
    throw new Error('يُسمح برفع ملفات الصور فقط (JPG / PNG / WebP / HEIC)')
  }

  const limit = Number(maxWidth || maxSize) || 1080
  const originalSize = Number(file.size) || 0

  const canUseWorker =
    typeof Worker !== 'undefined' &&
    typeof OffscreenCanvas !== 'undefined' &&
    typeof createImageBitmap === 'function'

  let result
  if (canUseWorker) {
    try {
      result = await compressInWorker(file, limit, quality)
    } catch {
      result = await compressOnMainThread(file, limit, quality)
    }
  } else {
    result = await compressOnMainThread(file, limit, quality)
  }

  const { blob, width, height } = result
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg'
  const compressedSize = Number(blob.size) || 0
  const originalLabel = formatBytes(originalSize)
  const compressedLabel = formatBytes(compressedSize)
  const sizeSummary = `${originalLabel} → ${compressedLabel}`

  return {
    blob,
    ext,
    contentType: ext === 'webp' ? 'image/webp' : 'image/jpeg',
    width,
    height,
    originalSize,
    compressedSize,
    originalLabel,
    compressedLabel,
    sizeSummary,
  }
}
