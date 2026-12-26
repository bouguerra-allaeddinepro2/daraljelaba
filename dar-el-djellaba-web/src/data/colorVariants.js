import { parseColorToken } from './colorSwatches'

/**
 * Normalize a raw color variant entry into a consistent shape:
 * { name, hex, isLight, images, sizes, stock, isOutOfStock }
 */
export function normalizeVariant(raw) {
  if (!raw || typeof raw !== 'object') return null
  const name = String(raw.name || '').trim()
  if (!name) return null
  const parsed = parseColorToken(raw.hex ? `${name}|${raw.hex}` : name)
  const images = Array.isArray(raw.images)
    ? raw.images.map((u) => String(u || '').trim()).filter(Boolean)
    : []
  const sizes = Array.isArray(raw.sizes)
    ? raw.sizes.map((s) => String(s || '').trim()).filter(Boolean)
    : []
  const stockNum = Number(raw.stock)
  const stock = Number.isFinite(stockNum) ? Math.max(0, Math.floor(stockNum)) : 0

  return {
    name,
    hex: raw.hex || parsed.hex,
    isLight: parsed.isLight,
    images,
    sizes,
    stock,
    isOutOfStock: stock <= 0,
  }
}

/**
 * Returns normalized color_variants array if present on product,
 * otherwise returns [] so legacy models continue working normally.
 */
export function getNormalizedVariants(product) {
  if (!product || !Array.isArray(product.color_variants)) return []
  return product.color_variants.map(normalizeVariant).filter(Boolean)
}

export function findVariantByName(variants, colorName) {
  if (!Array.isArray(variants) || !variants.length || !colorName) return null
  const target = String(colorName).split('|')[0].trim().toLowerCase()
  return (
    variants.find((v) => String(v.name || '').trim().toLowerCase() === target) || null
  )
}

export function getFirstAvailableVariant(variants) {
  if (!Array.isArray(variants) || !variants.length) return null
  return variants.find((v) => !v.isOutOfStock) || variants[0]
}

/**
 * Build the master list of sizes to show on the product page so unavailable
 * sizes for the selected color appear dimmed and struck through.
 */
export function getAllModelSizes(product, variants) {
  const ordered = []
  const seen = new Set()
  const add = (s) => {
    const clean = String(s || '').trim()
    if (!clean || seen.has(clean)) return
    seen.add(clean)
    ordered.push(clean)
  }
  if (Array.isArray(product?.sizes)) product.sizes.forEach(add)
  if (Array.isArray(variants)) {
    variants.forEach((v) => (v.sizes || []).forEach(add))
  }
  if (!ordered.length) return ['S', 'M', 'L', 'XL', 'XXL']
  return ordered
}

/**
 * Expand catalog products into display cards:
 * - Models WITH color_variants -> one independent card per color variant
 *   with URL /product/<ref>?color=<name> (ideal for Facebook Ads deep links).
 * - Legacy models WITHOUT color_variants -> single normal card as before.
 */
export function expandCatalogToVariantCards(products = []) {
  const cards = []
  for (const product of products) {
    const variants = getNormalizedVariants(product)
    if (variants.length > 0) {
      for (const variant of variants) {
        const cover = variant.images[0] || product.images?.[0] || ''
        const second = variant.images[1] || ''
        cards.push({
          cardKey: `${product.ref}::${variant.name}`,
          product,
          variant,
          isVariantCard: true,
          displayName: `${product.name} — ${variant.name}`,
          coverImage: cover,
          secondImage: second,
          availableQty: variant.stock,
          to: `/product/${encodeURIComponent(product.ref)}?color=${encodeURIComponent(variant.name)}`,
        })
      }
    } else {
      cards.push({
        cardKey: `${product.ref}`,
        product,
        variant: null,
        isVariantCard: false,
        displayName: product.name,
        coverImage: product.images?.[0] || '',
        secondImage: product.images?.[1] || '',
        availableQty: Number(product.availableQty) || 0,
        to: `/product/${encodeURIComponent(product.ref)}`,
      })
    }
  }
  return cards
}
