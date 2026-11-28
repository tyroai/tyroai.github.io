import { useCallback } from "react"
import { useSearchParams } from "react-router-dom"
import { DEFAULT_PRODUCT, isProduct } from "@/cbot/products"

const KEY = "tyro-cbot-product"

// Depolama kapalı olabilir (gizli pencere, engelli site verisi): okunamazsa varsayılana düşer.
function remembered() {
  try {
    const v = localStorage.getItem(KEY)
    return v && isProduct(v) ? v : null
  } catch {
    return null
  }
}

function remember(product) {
  try {
    localStorage.setItem(KEY, product)
  } catch {
    // kalıcı olmaz, adresteki seçim yine çalışır
  }
}

/**
 * Seçili ürün adreste (`?p=corn`): yenilemede ve paylaşılan bağlantıda korunur. Adreste yoksa son
 * seçilen ürün gelir; böylece kenar çubuğundan başka sayfaya geçince ürün mısıra dönmez.
 */
export function useProduct() {
  const [params, setParams] = useSearchParams()
  const raw = params.get("p")
  const product = raw && isProduct(raw) ? raw : (remembered() ?? DEFAULT_PRODUCT)
  const setProduct = useCallback(
    (next) => {
      remember(next)
      setParams(
        (prev) => {
          const p = new URLSearchParams(prev)
          p.set("p", next)
          return p
        },
        { replace: true },
      )
    },
    [setParams],
  )
  return [product, setProduct]
}
