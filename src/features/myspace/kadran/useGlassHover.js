import { useEffect } from "react"

// Kadran'daki cam yüzeyler: widget kartları, kadran kartı, TYRO yardım kartı.
const CARD = '.ms-surface, .kd-card, [data-tour="helporb"]'

/**
 * Kadran'da cam kartın üstüne gelince ışık (prototip): imlecin olduğu yerde camın içi ve kenarı
 * aydınlanır, kart yerinden oynamaz. Kart `data-hov` alır (ışık ve derin gölge yumuşakça gelir);
 * imlecin yeri kartın kendisine `--kd-hx/--kd-hy` olarak yazılır (kayıtlı, kalıtılmaz — alt ağaç
 * yeniden hesaplanmaz), karede en çok bir kez. Yalnız fare ve dokunmatik olmayan işaretçi;
 * azaltılmış harekette ışık izlemez, kartın üstünde sabit durur. Telefonda yok.
 */
export function useGlassHover(rootRef, on = true) {
  useEffect(() => {
    const root = rootRef.current
    if (!on || !root || !matchMedia("(hover: hover) and (pointer: fine)").matches) return
    const still = matchMedia("(prefers-reduced-motion: reduce)")
    let cur = null
    let pos = null
    let raf = 0
    const leave = () => {
      cur?.removeAttribute("data-hov")
      cur = null
    }
    const move = (e) => {
      if (e.pointerType !== "mouse") return
      const card = e.target instanceof Element ? e.target.closest(CARD) : null
      if (card !== cur) {
        leave()
        cur = card && root.contains(card) ? card : null
        cur?.setAttribute("data-hov", "")
      }
      if (!cur || still.matches) return
      pos = [e.clientX, e.clientY]
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        if (!cur || !pos) return
        const r = cur.getBoundingClientRect()
        // Ekrandaki konum kartın kendi px'ine çevrilir: kart küçültülmüşse (`zoom`, alçak ekran) ışık
        // imlecin altında kalsın.
        const k = r.width ? cur.offsetWidth / r.width : 1
        cur.style.setProperty("--kd-hx", `${Math.round((pos[0] - r.left) * k)}px`)
        cur.style.setProperty("--kd-hy", `${Math.round((pos[1] - r.top) * k)}px`)
      })
    }
    root.addEventListener("pointermove", move, { passive: true })
    root.addEventListener("pointerleave", leave)
    return () => {
      cancelAnimationFrame(raf)
      root.removeEventListener("pointermove", move)
      root.removeEventListener("pointerleave", leave)
      leave()
    }
  }, [rootRef, on])
}
