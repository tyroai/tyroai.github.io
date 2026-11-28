import { useEffect, useRef } from "react"
import { useSidebar } from "@/components/ui/sidebar"
import { useMediaQuery } from "@/hooks/useMediaQuery"

/**
 * Tablet dikeyde (768–1099 px) kenar çubuğu ikon rayına iner, genişte yeniden açılır.
 *
 * 240 px'lik açık kolon 820 px'lik bir iPad'de sayfaya 580 px bırakıyordu: Sefer Takibi'nde
 * harita düşüyor, tablolar sıkışıyordu (docs/mobile.md). Karar yalnız eşik GEÇİLİNCE verilir;
 * kişi rayı aynı genişlikte elle açarsa açık kalır. Hiçbir şey çizmez.
 */
export function TabletRail() {
  const { setOpen } = useSidebar()
  const tablet = useMediaQuery("(min-width: 768px) and (max-width: 1099px)")
  const prev = useRef(null)

  useEffect(() => {
    if (prev.current === tablet) return
    // İlk ölçümde yalnız tablette kapatılır: masaüstünde kişinin açık bıraktığı çubuğa dokunulmaz.
    if (prev.current !== null || tablet) setOpen(!tablet)
    prev.current = tablet
  }, [tablet, setOpen])

  return null
}
