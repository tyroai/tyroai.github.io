import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { floatApp } from "./lib/hooks.js"
import { keyText, noKeys } from "./lib/keys.js"

/**
 * Zarif ipucu: herhangi bir öğeye (SVG dahil) `data-tip="Kısa metin"` koymak yeter; `data-tip-k="⌘K"` kısayol ekler.
 * Parmakla: basılmayan öğede (rakam, etiket, simge) tek dokunuş, düğmede 350 ms basılı tutmak; sonraki dokunuş ya da kaydırma kapatır.
 * Zengin içerik için `showTip(x, y, node)` / `hideTip()` (grafiklerin üstüne gelme kutusu aynı camdan).
 */
let push = () => {}
export const showTip = (x, y, node) => push({ x, y, node, rich: true })
export const hideTip = () => push(null)

/** Dokununca zaten bir iş yapan yer mi: düğme, bağlantı, satır ya da tutulup çekilen şey */
const HOT = 'button, a[href], input, select, textarea, label, summary, [role="button"], [role="option"], [role="radio"], [role="switch"], [role="slider"]'
const hot = (el, tip) => { const f = el.closest('[tabindex="0"]'); return !!el.closest(HOT) || (!!f && tip.contains(f)) || /pointer|grab|move|resize/.test(getComputedStyle(el).cursor) }
const HOLD = 350, SLIP = 9

export function Tips() {
  const [t, set] = useState(null)
  const box = useRef(null)
  const [at, setAt] = useState({ x: -999, y: -999, below: false })
  useEffect(() => {
    push = set
    let timer, cur = null, lit = null, press = null, mute = 0
    const off = () => { clearTimeout(timer); cur = null; lit = null; set((p) => (p?.rich ? p : null)) }
    const show = (el) => { if (!el.isConnected || !el.dataset.tip) return; cur = lit = el; const r = el.getBoundingClientRect(); set({ el, left: r.left, x: r.left + r.width / 2, y: r.top, h: r.height, text: el.dataset.tip, k: el.dataset.tipK }) }
    const over = (e) => {
      if (e.pointerType === "touch") return
      const el = e.target.closest?.("[data-tip]")
      if (el === cur) return
      off()
      if (!el || !el.dataset.tip) return
      cur = el
      timer = setTimeout(() => show(el), 260)
    }
    const focus = (e) => { const el = e.target.closest?.("[data-tip]"); if (el?.matches(":focus-visible")) show(el) }
    // ── parmak ──
    const down = (e) => {
      const el = e.pointerType === "touch" && e.isPrimary ? e.target.closest?.("[data-tip]") : null, was = lit
      off(); press = null
      if (!el?.dataset.tip) return
      press = { el, x: e.clientX, y: e.clientY, hot: hot(e.target, el), again: was === el }
      if (press.hot) timer = setTimeout(() => { if (press) { press.held = true; show(el) } }, HOLD)
    }
    const slide = (e) => { if (press && e.pointerType === "touch" && Math.hypot(e.clientX - press.x, e.clientY - press.y) > SLIP) { off(); press = null } }
    const up = (e) => {
      if (!press || e.pointerType !== "touch") return
      if (press.held) mute = performance.now() + 400 // basılı tutmak sormaktı, basmak değil
      else if (press.hot) off()
      else if (!press.again) show(press.el)
      press = null
    }
    const lost = () => { if (press) { off(); press = null } }
    const click = (e) => { if (performance.now() < mute) { mute = 0; e.preventDefault(); e.stopPropagation() } }
    const menu = (e) => { if (press) e.preventDefault() }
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
    const on = [["pointerdown", down, true], ["pointermove", slide, true], ["pointerup", up, true], ["pointercancel", lost, true], ["click", click, true], ["contextmenu", menu, true], ["scroll", off, true], ["focusin", focus], ["focusout", off]]
    on.forEach((a) => document.addEventListener(...a))
    window.addEventListener("hashchange", gone)
    window.addEventListener("popstate", gone)
    return () => { push = () => {}; clearTimeout(timer); clearInterval(watch); document.removeEventListener("pointerover", over); on.forEach((a) => document.removeEventListener(...a)); window.removeEventListener("hashchange", gone); window.removeEventListener("popstate", gone) }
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
      {t.node ?? t.text}{t.k && !noKeys && <kbd>{keyText(t.k)}</kbd>}
    </div>, document.body)
}
