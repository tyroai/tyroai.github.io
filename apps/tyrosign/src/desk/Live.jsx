// Canlı yüzey: metin değişince yalnız değişen harf yenilenir. Gömülü görseller yeniden çözülmez, yazarken titreme olmaz.
import { memo, useLayoutEffect, useMemo, useRef } from "react"
import { useSize } from "@tyro/ui"
import { ratioOf, surfaceSvg } from "../cards/index.jsx"
import { signatureHtml } from "../signatures/index.js"
import { cardUrl } from "../state/index.js"

function sync(a, b) {
  const x = [...a.childNodes], y = [...b.childNodes]
  y.forEach((n, i) => {
    const o = x[i]
    if (!o) return a.append(n)
    if (o.nodeName !== n.nodeName) return o.replaceWith(n)
    if (o.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return undefined }
    for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name)
    for (const { name, value } of n.attributes) if (o.getAttribute(name) !== value) o.setAttribute(name, value)
    return sync(o, n)
  })
  x.slice(y.length).forEach((n) => n.remove())
}
/** ref'in içini yeni metne en az dokunuşla getir */
export function useMorph(html) {
  const ref = useRef(null)
  useLayoutEffect(() => { const t = document.createElement("template"); t.innerHTML = html; sync(ref.current, t.content) }, [html])
  return ref
}
/** Kimliğin bir yüzeyi: kabının genişliğini doldurur */
export const LiveSurface = memo(function LiveSurface({ identity: i, surface, dark, bleed, className = "", style }) {
  const svg = useMemo(() => surfaceSvg(i, surface, { dark, bleed, url: surface === "card-back" || surface === "badge" ? cardUrl(i.id) : undefined }), [i, surface, dark, bleed])
  return <span ref={useMorph(svg)} className={`sg-face ${className}`} role="img" aria-label={i.name} style={{ aspectRatio: ratioOf(surface), ...style }} />
})
/** Posta imzası: gerçek HTML, kabına sığacak kadar küçülür (html: hazır metin). max: en çok kaç kat */
export const LiveSignature = memo(function LiveSignature({ identity, variant = "full", html, max = 1, onPart, className = "" }) {
  const [box, { w }] = useSize(), body = useMemo(() => html ?? signatureHtml(identity, { variant }), [identity, variant, html]), own = +(body.match(/width="(\d+)"/)?.[1] ?? 600), k = w ? Math.min(max, w / own) : 1
  const tap = (e) => { if (e.target.closest?.("a")) e.preventDefault(); const el = e.target.closest?.("[data-part]"); if (el && onPart) onPart(el.dataset.part, el) }
  return <div ref={box} className={`sg-sign ${className}`} data-live={!!onPart || undefined} onClick={tap}><div ref={useMorph(body)} style={{ zoom: k, width: own }} /></div>
})
