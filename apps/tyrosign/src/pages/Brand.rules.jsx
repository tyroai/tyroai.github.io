import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Segmented, toast, usePhone, useSize } from "@tyro/ui"
import { brand, team, toggleRequired, useSign } from "../state/index.js"
import { SignatureView } from "../signatures/View.jsx"

// Zorunlu tutulabilen parçalar: solda kim, sağda nasıl ulaşılır
const LEFT = [["name", "Ad"], ["role", "Unvan"], ["company", "Şirket"]], RIGHT = [["phone", "Cep"], ["office", "Santral"], ["mail", "E-posta"], ["linkedin", "LinkedIn"]]
const gaps = (k) => (k === "phone" ? team().filter((p) => !p.phone).length : 0)

/** Anatomi levhası (Çizgi kurulumuyla: solda kim, sağda nasıl; teller hiçbir yazının üstünden geçmez): imzanın parçalarından kenara çizgi iner; dokunulan parça herkes için zorunlu olur */
function Anatomy({ identity }) {
  useSign()
  const req = brand().required, box = useRef(null), [ref, { w }] = useSize(), [d, setD] = useState({}), phone = usePhone()
  const id = useMemo(() => ({ ...identity, signature: "cizgi", hidden: [], banner: null }), [identity])
  useLayoutEffect(() => {
    const draw = () => {
      const root = box.current; if (!root) return
      const R = root.getBoundingClientRect(), out = {}
      for (const [side, list] of [[-1, LEFT], [1, RIGHT]]) for (const [k] of list) {
        const a = root.querySelector(`.sg-sign [data-part="${k}"]`), pin = root.querySelector(`[data-pin="${k}"] i`); if (!a || !pin) continue
        const range = document.createRange(); range.selectNodeContents(a)
        const t = range.getBoundingClientRect(), q = pin.getBoundingClientRect(), x0 = (side < 0 ? t.left - 7 : t.right + 7) - R.left, y0 = t.top + t.height / 2 - R.top, x1 = q.left + q.width / 2 - R.left - side * 9, y1 = q.top + q.height / 2 - R.top, m = x1 - side * 54
        out[k] = phone ? "" : `M${x0} ${y0}H${side < 0 ? Math.min(x0, m) : Math.max(x0, m)}C${x1 - side * 26} ${y0} ${x1 - side * 30} ${y1} ${x1} ${y1}`
      }
      setD((p) => (JSON.stringify(p) === JSON.stringify(out) ? p : out))
    }
    draw(); const t = setTimeout(draw, 350); return () => clearTimeout(t)
  }, [id, w, req, phone])
  const flip = (k, label) => { const on = req.includes(k), undo = toggleRequired(k); if (undo) toast(on ? `${label} artık seçmeli` : `${label} artık zorunlu`, { undo }) }
  const Pins = ({ list, side }) => <div className="sgb-pins" data-side={side}>{list.map(([k, label]) => { const on = req.includes(k), n = gaps(k); return <button key={k} type="button" data-pin={k} aria-pressed={on} aria-disabled={k === "name" || undefined} data-tip={k === "name" ? "Ad hep zorunlu" : on ? "Dokun, seçmeli olsun" : "Dokun, zorunlu olsun"} onClick={() => flip(k, label)}><span>{label}<small data-bos={n > 0 || undefined}>{n ? `${n} kişide boş` : on ? "Zorunlu" : "Seçmeli"}</small></span><i /></button> })}</div>
  return (
    <div ref={(el) => { box.current = el; ref.current = el }} className="sgb-plate" data-light="zorunlu">
      <svg className="sgb-wires" aria-hidden="true">{Object.entries(d).map(([k, v]) => v && <path key={k} d={v} data-on={req.includes(k) || undefined} />)}</svg>
      <Pins list={LEFT} side="l" />
      <div className="sgb-mail"><SignatureView identity={id} onPart={(k) => { const f = [...LEFT, ...RIGHT].find(([x]) => x === k); if (f && k !== "name") flip(k, f[1]) }} /></div>
      <Pins list={RIGHT} side="r" />
    </div>
  )
}

const USED = [[300, "Soyad"], [400, "Bilgi"], [600, "Ad"]]
/** Yazının kendisi denetim: harflerin üstünde sağa sola çek, kalınlık değişsin. Çentikler markanın kullandığı üç kalınlık */
function Type({ text }) {
  const [wght, setW] = useState(300), [font, setFont] = useState("onest"), held = useRef(false), box = useRef(null)
  const to = (e) => { const r = box.current.getBoundingClientRect(), v = 100 + Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * 800, near = USED.find(([u]) => Math.abs(u - v) < 22); setW(Math.round(near ? near[0] : v)) }
  useEffect(() => { const el = box.current, stop = (e) => held.current && e.preventDefault(); el.addEventListener("touchmove", stop, { passive: false }); return () => el.removeEventListener("touchmove", stop) }, [])
  const mail = font === "posta", key = (e) => { const s = { ArrowRight: 50, ArrowUp: 50, ArrowLeft: -50, ArrowDown: -50 }[e.key]; if (s) { e.preventDefault(); setW((v) => Math.min(900, Math.max(100, v + s))) } }
  return (
    <div className="sgb-type" data-font={font}>
      <div className="sgb-type-top"><Segmented size="sm" label="Yazı tipi" value={font} onChange={setFont} options={[{ id: "onest", label: "Onest", tip: "Kart, kapak ve ekranlar" }, { id: "posta", label: "Postada", tip: "İmzada alıcının bilgisayarındaki yazı tipi" }]} /></div>
      <div ref={box} className="sgb-word" role="slider" tabIndex={0} aria-label="Kalınlık" aria-valuemin={100} aria-valuemax={900} aria-valuenow={wght} onPointerDown={(e) => { held.current = true; e.currentTarget.setPointerCapture(e.pointerId); to(e) }} onPointerMove={(e) => held.current && to(e)} onPointerUp={() => { held.current = false }} onPointerCancel={() => { held.current = false }} onKeyDown={key}>
        <b style={{ fontWeight: mail ? (wght > 500 ? 700 : 400) : wght }}>{text}</b>
        <span className="sgb-scale"><u style={{ left: `${(wght - 100) / 8}%` }}>{wght}</u>{USED.map(([v, l]) => <s key={v} style={{ left: `${(v - 100) / 8}%` }} data-on={v === wght || undefined} data-tip={`${l}, ${v}`} />)}</span>
      </div>
      <p className="sgb-glyphs" style={{ fontWeight: mail ? 400 : wght }} aria-hidden="true">ğüşıöçİ ₺ 0123456789 &amp; @</p>
    </div>
  )
}

export const Rules = ({ identity }) => (
  <div className="ty-page sgb-rules">
    <section aria-label="Zorunlu alanlar"><header><h2>Zorunlu alanlar</h2><p>Kırmızı olanlar herkesin imzasında bulunmalı; dokun, değiştir</p></header><Anatomy identity={identity} /></section>
    <section aria-label="Yazı"><header><h2>Yazı</h2><p>Harflerin üstünde sağa sola çek, kalınlığı değişsin</p></header><Type text={identity.companyName} /></section>
  </div>
)
