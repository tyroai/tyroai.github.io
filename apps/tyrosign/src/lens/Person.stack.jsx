// Kişinin yüzeyi, gerçek boyunda: önce imza, altındaki şeritten öteki dördü. Işık çizgisi sürüklenir: solu dışarıda görünen, sağı yenisi.
import { memo, useEffect, useRef, useState } from "react"
import { clamp, day, isCalm } from "@tyro/ui"
import { Surface } from "../cards/index.jsx"
import { SignatureView } from "../signatures/View.jsx"
import { Safe } from "../pages/Team.safe.jsx"
import { surfacesOf } from "../state/index.js"

const RATIO = { background: 16 / 9, cover: 4, "card-front": 85 / 55, badge: 54 / 86, signature: 3 }, SHORT = { signature: "İmza", "card-front": "Kartvizit", badge: "Yaka kartı", cover: "Kapak", background: "Toplantı" }
const Face = memo(function Face({ who, k }) { return <Safe tone="var(--ty-well)" ratio={RATIO[k]}>{k === "signature" ? <SignatureView identity={who} /> : <Surface identity={who} surface={k} label="" />}</Safe> })

export function Stack({ from, to, split, id, now }) {
  const box = useRef(null), drag = useRef(false), [x, setX] = useState(split ? 0.5 : 0), [k, pick] = useState("signature"), state = surfacesOf(id)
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
    <div className="sgp-goster">
      {split && <p className="sgp-iki"><span>Yayındaki</span><span>{now ? "Talep edilen" : "Yenisi"}</span></p>}
      <div ref={box} className="sgp-stack" data-k={k} data-split={split || undefined} style={{ "--x": `${x * 100}%` }}>
        <div className="sgp-pile"><Face who={to} k={k} /></div>
        {split && <div className="sgp-pile" data-old aria-hidden="true"><Face who={from} k={k} /></div>}
        {split && <div className="sgp-curtain" role="slider" tabIndex={0} aria-label="Yayındaki ve yenisi" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(x * 100)}
          onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); put(e) }} onPointerMove={(e) => drag.current && put(e)} onPointerUp={() => { drag.current = false }} onPointerCancel={() => { drag.current = false }}
          onKeyUp={() => { drag.current = false }} onKeyDown={(e) => { const d = { ArrowLeft: -0.05, ArrowRight: 0.05, Home: -1, End: 1 }[e.key]; if (d) { e.preventDefault(); drag.current = true; setX((v) => clamp(v + d, 0, 1)) } }}><i /></div>}
      </div>
      <div className="sgp-serit" role="radiogroup" aria-label="Yüzey">{Object.keys(SHORT).map((s) => { const q = state.find((z) => z.id === s); return <button key={s} type="button" role="radio" aria-checked={k === s} data-tip={q.sealNo ? `${day(q.at)} tarihli${q.state === "eski" ? ", eski" : ""}` : "Hiç yayınlanmadı"} onClick={() => pick(s)}>{SHORT[s]}{q.state !== "guncel" && <i data-s={q.state} />}</button> })}</div>
    </div>
  )
}
