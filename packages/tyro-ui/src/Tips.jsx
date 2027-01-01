import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { floatApp } from "./lib/hooks.js"

/**
 * Zarif ipucu: herhangi bir öğeye (SVG dahil) `data-tip="Kısa metin"` koymak yeter; `data-tip-k="⌘K"` kısayol ekler.
 * Zengin içerik için `showTip(x, y, node)` / `hideTip()` (grafiklerin üstüne gelme kutusu aynı camdan).
 */
let push = () => {}
export const showTip = (x, y, node) => push({ x, y, node, rich: true })
export const hideTip = () => push(null)

export function Tips() {
  const [t, set] = useState(null)
  const box = useRef(null)
  const [at, setAt] = useState({ x: -999, y: -999, below: false })
  useEffect(() => {
    push = set
    let timer, cur = null
    const off = () => { clearTimeout(timer); cur = null; set((p) => (p?.rich ? p : null)) }
    const over = (e) => {
      if (e.pointerType === "touch") return
      const el = e.target.closest?.("[data-tip]")
      if (el === cur) return
      off()
      if (!el || !el.dataset.tip) return
      cur = el
      timer = setTimeout(() => { if (!el.isConnected || !el.dataset.tip) return; const r = el.getBoundingClientRect(); set({ el, left: r.left, x: r.left + r.width / 2, y: r.top, h: r.height, text: el.dataset.tip, k: el.dataset.tipK }) }, 260)
    }
    const focus = (e) => { const el = e.target.closest?.("[data-tip]"); if (el?.matches(":focus-visible")) { const r = el.getBoundingClientRect(); set({ x: r.left + r.width / 2, y: r.top, h: r.height, text: el.dataset.tip, k: el.dataset.tipK }) } }
    document.addEventListener("pointerover", over)
    // Sayfa değişirse ya da ipucunu açan öğe kalkarsa kutu asılı kalmaz
    const gone = () => { off(); set(null) }
    const watch = setInterval(() => {
      if (!cur) return
      const r = cur.getBoundingClientRect(), text = cur.dataset.tip
      if (!cur.isConnected || !text) return off()
      // Açıkken öğe kayarsa kapanır, metni değişirse yenisi yazar
      set((p) => (!p || p.rich || p.el !== cur ? p : Math.abs(r.left - p.left) + Math.abs(r.top - p.y) > 6 ? null : p.text === text ? p : { ...p, text }))
    }, 300)
    document.addEventListener("pointerdown", off, true)
    window.addEventListener("hashchange", gone)
    window.addEventListener("popstate", gone)
    document.addEventListener("scroll", off, true)
    document.addEventListener("focusin", focus)
    document.addEventListener("focusout", off)
    return () => { push = () => {}; clearTimeout(timer); document.removeEventListener("pointerover", over); clearInterval(watch); document.removeEventListener("pointerdown", off, true); window.removeEventListener("hashchange", gone); window.removeEventListener("popstate", gone); document.removeEventListener("scroll", off, true); document.removeEventListener("focusin", focus); document.removeEventListener("focusout", off) }
  }, [])
  useLayoutEffect(() => {
    if (!t || !box.current) return
    const b = box.current.getBoundingClientRect(), gap = t.rich ? 16 : 8
    const below = t.y - b.height - gap < 8
    setAt({ x: Math.max(8, Math.min(innerWidth - b.width - 8, t.x - b.width / 2)), y: below ? t.y + (t.h ?? 0) + gap : t.y - b.height - gap, below })
  }, [t])
  if (!t) return null
  return createPortal(
    <div ref={box} data-ty-app={floatApp()} className="ty-tip" role="tooltip" data-rich={t.rich || undefined} style={{ left: at.x, top: at.y }}>
      {t.node ?? t.text}{t.k && <kbd>{t.k}</kbd>}
    </div>, document.body)
}
