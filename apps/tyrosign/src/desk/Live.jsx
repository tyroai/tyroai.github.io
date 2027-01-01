// Canlı yüzey: metin değişince yalnız değişen harf yenilenir. Gömülü görseller yeniden çözülmez, yazarken titreme olmaz.
import { memo, useLayoutEffect, useMemo, useRef } from "react"
import { ratioOf, surfaceSvg } from "../cards/index.jsx"
import { useFit } from "../signatures/fit.js"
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
/** ref'in içini yeni metne en az dokunuşla getir (own: dışarıdan gelen ref) */
export function useMorph(html, own) {
  const mine = useRef(null), ref = own ?? mine
  useLayoutEffect(() => { const t = document.createElement("template"); t.innerHTML = html; sync(ref.current, t.content) }, [html])
  return ref
}
/** Kimliğin bir yüzeyi: kabının genişliğini doldurur */
export const LiveSurface = memo(function LiveSurface({ identity: i, surface, dark, bleed, className = "", style }) {
  const svg = useMemo(() => surfaceSvg(i, surface, { dark, bleed, url: surface === "card-back" || surface === "badge" ? cardUrl(i.id) : undefined }), [i, surface, dark, bleed])
  return <span ref={useMorph(svg)} className={`sg-face ${className}`} role="img" aria-label={i.name} style={{ aspectRatio: ratioOf(surface), ...style }} />
})
/** Bağlantılar dokunulur kalır ama klavye sırasına girmez */
const still = (html) => html.replaceAll("<a ", '<a tabindex="-1" ')
/**
 * Posta imzası: gerçek HTML, kabına sığacak kadar küçülür (html: hazır metin). max: en çok kaç kat
 * onPart(parça, öğe): canlı, bağlantılar klavyeyle de açılır · quiet: dokunulur, odak almaz (masa, gecenin yüzü) · ikisi de yoksa resim: inert
 */
export const LiveSignature = memo(function LiveSignature({ identity, variant = "full", html, max = 1, onPart, quiet, className = "" }) {
  const ink = useRef(null), pic = !onPart && !quiet, body = useMemo(() => { const h = html ?? signatureHtml(identity, { variant }); return quiet ? still(h) : h }, [identity, variant, html, quiet])
  useMorph(body, ink)
  const { box, own, boxStyle, inkStyle } = useFit(body, ink, max)
  const tap = (e) => { if (e.target.closest?.("a")) e.preventDefault(); const el = e.target.closest?.("[data-part]"); if (el && onPart) onPart(el.dataset.part, el) }
  return <div ref={box} className={`sg-sign ${className}`} data-live={!!onPart || undefined} role={pic ? "img" : undefined} aria-label={pic ? `${identity.name}, imza` : undefined} style={boxStyle} onClick={tap}><div ref={ink} inert={pic} style={{ width: own, ...inkStyle }} /></div>
})
