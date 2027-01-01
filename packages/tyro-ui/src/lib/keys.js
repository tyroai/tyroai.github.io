// Kısayol ve odak: tek yazıcı, son girdinin türü, pencerenin içinde dönen Tab, kapanınca geri dönen odak.
import { useEffect, useRef } from "react"

export const isMac = typeof navigator === "undefined" || /mac|iphone|ipad/i.test(navigator.userAgent)
/** Yalnız parmakla kullanılan cihaz: klavyesi yok, kısayol yazmak boşuna */
export const noKeys = typeof matchMedia !== "undefined" && matchMedia("(hover: none) and (pointer: coarse)").matches
const MODS = [["⌘", "Ctrl"], ["⌥", "Alt"], ["⇧", "Shift"]]
/** Kısayollar kaynakta hep Mac yazımıyla durur ("⌘K", "⇧⌘Z"); ötekilerde "Ctrl K", "Ctrl Shift Z" okunur, telefonda yazılmaz. */
export const keyText = (s) => (noKeys && /^[⌘⌥⇧]/.test(s ?? "") ? "" : isMac || !/[⌘⌥⇧]/.test(s ?? "") ? s : [...MODS.filter(([m]) => s.includes(m)).map(([, w]) => w), s.replace(/[⌘⌥⇧]/g, "").trim()].filter(Boolean).join(" "))

let last = { key: "", at: -1e9 }
if (typeof window !== "undefined") {
  window.addEventListener("keydown", (e) => { if (!/^(Shift|Meta|Control|Alt)/.test(e.key)) last = { key: e.key, at: performance.now() } }, true)
  window.addEventListener("pointerdown", () => { last = { key: "", at: performance.now() } }, true)
}
/** Son iş klavyeyle mi yapıldı: byKey() ya da byKey("Enter", " ") */
export const byKey = (...only) => !!last.key && performance.now() - last.at < 2500 && (!only.length || only.includes(last.key))

/** Kutunun içinde Tab ile durulan yerler */
export const stops = (box) => [...box.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]')].filter((x) => x.tabIndex >= 0 && x.getClientRects().length)
/** onKeyDown: Tab kutudan çıkmaz, sondan başa döner */
export function keepTab(e, box) {
  if (e.key !== "Tab" || e.defaultPrevented || !box) return
  const all = stops(box), i = all.indexOf(document.activeElement), end = all.length - 1
  if (i < 0 ? false : e.shiftKey ? i > 0 : i < end) return
  e.preventDefault()
  all[e.shiftKey ? end : 0]?.focus()
}

const quote = (v) => `"${v.replace(/["\\]/g, "\\$&")}"`
/** Öğeyi sonra yeniden bulan işlev: açan düğme arada yeniden çizildiyse aynı adlı olana dönülür */
function trace(el) {
  if (!el || el === document.body) return () => null
  const light = el.dataset?.light, name = el.getAttribute?.("aria-label")
  const q = el.id ? `[id=${quote(el.id)}]` : light ? `[data-light=${quote(light)}]` : name ? `${el.localName}[aria-label=${quote(name)}]` : null
  return () => (el.isConnected ? el : q && document.querySelector(q))
}
/** Açılan pencere kapanınca (klavyeyle kapatıldıysa) odak açana döner; pencere açıkken başka yere odaklanıldıysa oraya. */
export function useBack(open, box) {
  const from = useRef(null)
  if (open) from.current ??= trace(document.activeElement)
  else from.current = null
  useEffect(() => {
    if (!open) return undefined
    // Sor'dan ya da menüden açıldıysa çizim anındaki odak onlarla birlikte gitti; o arada odak onların açanına döndü
    const now = document.activeElement
    let back = now && now !== document.body && !box.current?.contains(now) ? trace(now) : from.current
    const see = (e) => { if (e.target !== document.body && !box.current?.contains(e.target) && !e.target.closest?.(".ty-float, .tys-pop")) back = trace(e.target) }
    document.addEventListener("focusin", see)
    return () => {
      document.removeEventListener("focusin", see)
      if (byKey() && (!document.activeElement || document.activeElement === document.body)) back?.()?.focus({ preventScroll: true })
    }
  }, [open]) // eslint-disable-line
}
