import { useEffect, useMemo, useRef, useState } from "react"
import { useFit } from "./fit.js"
import { baked, signatureHtml, signatureImages } from "./index.js"

/**
 * Ekranda imza: gerçek posta HTML'i. Kabına sığmazsa küçülür. onPart(parça, öğe): dokunulan parça · picked: işaretli parça
 * onPart yoksa resimdir: inert, bağlantıları odak almaz.
 * html: hazır metin (koyu dönüşüm uygulanmış hâl) verilirse o çizilir. Görseller hazır olunca gönderilecek PNG/JPEG'e döner.
 */
export function SignatureView({ identity, variant = "full", images, html, onPart, picked, className = "", style }) {
  const ink = useRef(null), [tick, setTick] = useState(0)
  useEffect(() => {
    if (html || images || baked(identity, variant)) return undefined
    let live = true
    signatureImages(identity, { variant }).then(() => live && setTick((n) => n + 1), () => {})
    return () => { live = false }
  }, [identity, variant, images, html])
  const body = useMemo(() => html ?? signatureHtml(identity, { variant, images }), [identity, variant, images, html, tick])
  const { box, k, own, boxStyle, inkStyle } = useFit(body, ink)
  const tap = (e) => { const el = e.target.closest?.("[data-part]"); if (el && onPart) { e.preventDefault(); onPart(el.dataset.part, el) } else if (e.target.closest?.("a")) e.preventDefault() }
  return (
    <div ref={box} className={`sg-sign ${className}`} data-live={!!onPart || undefined} role={onPart ? undefined : "img"} aria-label={onPart ? undefined : `${identity.name}, imza`} style={{ ...boxStyle, ...style }} onClick={tap}>
      {picked && <style>{`.sg-sign [data-part="${CSS.escape(picked)}"]{outline:2px solid var(--ty-light);outline-offset:3px;border-radius:3px}`}</style>}
      <div ref={ink} inert={!onPart} style={{ width: k < 1 ? own : undefined, ...inkStyle }} dangerouslySetInnerHTML={{ __html: body }} />
    </div>
  )
}
