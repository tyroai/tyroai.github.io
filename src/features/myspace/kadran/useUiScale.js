import { useLayoutEffect } from "react"

/**
 * Uygulamanın o anki ölçeği (kök yazı / 16; alçak masaüstü ekranda 0,8–1, `styles/theme.css`)
 * öğeye `--kd-z` olarak yazılır: Kadran'ın px ile yazılmış parçaları (kadran kartı, pano satırları)
 * öteki kartlar gibi küçülür. Pencere boyu değişince güncellenir; React durumu yok.
 */
export function useUiScale(ref, enabled) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    if (!enabled) {
      el.style.removeProperty("--kd-z")
      return undefined
    }
    const set = () => {
      const root = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
      const z = Math.min(1, root / 16)
      if (z < 1) el.style.setProperty("--kd-z", z.toFixed(4))
      else el.style.removeProperty("--kd-z")
    }
    set()
    window.addEventListener("resize", set)
    return () => window.removeEventListener("resize", set)
  }, [ref, enabled])
}
