// Yığın: kişinin beş yüzeyi, gerçekte durdukları gibi. Işık çizgisi sürüklenir: solu dışarıda görünen, sağı şimdiki kayıt.
import { memo, useEffect, useRef, useState } from "react"
import { clamp, day, isCalm } from "@tyro/ui"
import { Surface } from "../cards/index.jsx"
import { SignatureView } from "../signatures/View.jsx"
import { Safe } from "../pages/Team.safe.jsx"
import { surfacesOf } from "../state/index.js"

/** Tek yığın. dim: yüzey → durum (geride kalan yüzey soluk) */
const Pile = memo(function Pile({ who, state }) {
  const Bit = ({ k, children }) => { const s = state?.find((x) => x.id === k); return <figure className="sgp-bit" data-k={k} data-state={s?.state} data-tip={s && `${s.label} · ${s.sealNo ? `sürüm ${s.sealNo}, ${day(s.at)}` : "hiç yayınlanmadı"}`}><Safe tone="var(--ty-well)" ratio={{ background: 16 / 9, cover: 4, "card-front": 85 / 55, badge: 54 / 86, signature: 3 }[k]}>{children}</Safe></figure> }
  return (
    <>
      <Bit k="background"><Surface identity={who} surface="background" /></Bit>
      <Bit k="cover"><Surface identity={who} surface="cover" /></Bit>
      <Bit k="signature"><SignatureView identity={who} /></Bit>
      <Bit k="card-front"><Surface identity={who} surface="card-front" /></Bit>
      <Bit k="badge"><i className="sgp-strap" /><Surface identity={who} surface="badge" /></Bit>
    </>
  )
})
export function Stack({ from, to, split, id, now }) {
  const box = useRef(null), drag = useRef(false), [x, setX] = useState(split ? 0.5 : 0), state = surfacesOf(id)
  // Perde bir kez açılır: iki hâl olduğu görülür
  useEffect(() => {
    if (!split) { setX(0); return undefined }
    if (isCalm()) { setX(0.5); return undefined }
    let raf; const t0 = performance.now(), f = (t) => { const u = clamp((t - t0 - 260) / 900, 0, 1); setX(1 - 0.5 * (1 - (1 - u) ** 3)); if (u < 1 && !drag.current) raf = requestAnimationFrame(f) }
    raf = requestAnimationFrame(f)
    return () => cancelAnimationFrame(raf)
  }, [split, from?.seal?.no])
  const put = (e) => { const r = box.current.getBoundingClientRect(); setX(clamp((e.clientX - r.left) / r.width, 0, 1)) }
  return (
    <div ref={box} className="sgp-stack" data-split={split || undefined} style={{ "--x": `${x * 100}%` }}>
      <div className="sgp-pile"><Pile who={to} state={split ? undefined : state} /></div>
      {split && <div className="sgp-pile" data-old aria-hidden="true"><Pile who={from} /></div>}
      {split && <div className="sgp-curtain" role="slider" tabIndex={0} aria-label="Yayındaki ve şimdiki" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(x * 100)}
        onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); put(e) }} onPointerMove={(e) => drag.current && put(e)} onPointerUp={() => { drag.current = false }} onPointerCancel={() => { drag.current = false }}
        onKeyUp={() => { drag.current = false }} onKeyDown={(e) => { const d = { ArrowLeft: -0.05, ArrowRight: 0.05, Home: -1, End: 1 }[e.key]; if (d) { e.preventDefault(); drag.current = true; setX((v) => clamp(v + d, 0, 1)) } }}>
        <i /><span data-side="l" style={{ opacity: x > 0.24 ? 1 : 0 }}>Sürüm {from.seal?.no}</span><span data-side="r" style={{ opacity: x < 0.76 ? 1 : 0 }}>{now ? "Talep" : "Şimdi"}</span>
      </div>}
    </div>
  )
}
