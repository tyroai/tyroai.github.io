// Şirket merceği: işaretin çizimi, tonlar, şirketin varsayılan tasarımları ve dosyalar
import { useMemo, useState } from "react"
import { Button, go, Lens, toast } from "@tyro/ui"
import { company } from "@tyro/world"
import { Art, ARTS } from "../art/index.jsx"
import { cmyk, contrast, Mark, MARKS, pal, PALETTES, SHAPES, TONE_LABEL, TONES } from "../brand/index.js"
import { CardFace, CARDS } from "../cards/index.jsx"
import { SIGNATURES } from "../signatures/index.js"
import { SignatureView } from "../signatures/View.jsx"
import { brand, setCompany, STATUS, team, useSign } from "../state/index.js"
import { saveAse, savePng, saveSvg } from "./Brand.export.js"
import { wear } from "./Brand.past.js"

/** Yapım çizimi: ızgara, daireler bir kez çizilir, sonra işaret dolar */
const Plan = ({ id, color }) => { const s = SHAPES[id], turn = s.turn ? `rotate(${s.turn} 32 32)` : undefined; return (
  <svg key={id} className="sgb-plan" viewBox="-12 -12 88 88" role="img" aria-label={`${s.name} işaretinin çizimi`} style={{ color }}>
    {[4, 32, 60].map((v) => <g key={v}><path d={`M${v} -12V76`} /><path d={`M-12 ${v}H76`} /></g>)}
    <g className="sgb-plan-mark"><foreignObject x="0" y="0" width="64" height="64"><Mark company={id} size={64} style={{ display: "block" }} /></foreignObject></g>
    <g transform={turn}>{s.guide.map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r} pathLength="1" style={{ animationDelay: `${k * 90}ms` }} />)}{s.guide.map(([x, y], k) => <path key={k} className="sgb-cross" d={`M${x - 1.4} ${y}h2.8M${x} ${y - 1.4}v2.8`} />)}</g>
  </svg>) }
const copy = (hex) => navigator.clipboard?.writeText(hex).then(() => toast(`${hex} kopyalandı`), () => toast("Pano kapalı"))
const Tones = ({ p }) => <div className="sgb-tones">{p.tones.map((c, k) => { const big = contrast("#ffffff", c) > 3; return <button key={TONES[k]} type="button" aria-label={`${TONE_LABEL[TONES[k]]} ${c}`} data-tip={`${TONE_LABEL[TONES[k]]} · ${cmyk(c).join(" ")}`} style={{ background: c, color: big ? "#fff" : "#14100e" }} onClick={() => copy(c)}><span>{c.slice(1)}</span></button> })}</div>

function Body({ id }) {
  useSign()
  const look = brand().companies[id], p = pal(look.palette), name = company(id).short, me = useMemo(() => wear(id, look), [id, look]), crew = team().filter((x) => x.companyId === id), fresh = crew.filter((x) => x.status === "guncel").length
  const put = (k, v, label) => { if (look[k] !== v) toast(`${name}: ${label}`, { undo: setCompany(id, { [k]: v }, `${name} ${label}`) }) }
  return <>
    <Plan id={id} color={p.accent} />
    <div className="sgb-solo" aria-hidden="true"><span style={{ background: p.ground, color: p.ink }}><Mark company={id} size={34} /><Mark company={id} size={20} /><Mark company={id} size={12} /></span><span style={{ background: p.accent, color: p.onAccent }}><Mark company={id} size={34} /></span><span style={{ background: p.ink, color: p.ground }}><Mark company={id} size={34} /></span></div>
    <div className="sgb-drops" role="group" aria-label="Palet">{PALETTES.map((x) => { const q = pal(x.id); return <button key={x.id} type="button" aria-label={x.label} aria-pressed={x.id === look.palette} data-tip={x.label} onClick={() => put("palette", x.id, x.label)} style={{ background: `conic-gradient(from 200deg, ${q.accent} 0 46%, ${q.second} 0 68%, ${q.tint} 0 84%, ${q.ink} 0)` }} /> })}</div>
    <div className="sgb-pair"><Tones p={p} /><Tones p={pal(look.palette, true)} /></div>
    <div className="sgb-row" role="group" aria-label="Kart">{CARDS.map((c) => <button key={c.id} type="button" aria-label={c.label} aria-pressed={c.id === look.card} data-tip={c.label} onClick={() => put("card", c.id, c.label)}><CardFace identity={{ ...me, card: c.id }} /></button>)}</div>
    <div className="sgb-row" data-kind="art" role="group" aria-label="Sanat">{ARTS.map((a) => <button key={a.id} type="button" aria-label={a.label} aria-pressed={a.id === look.art} data-tip={a.label} onClick={() => put("art", a.id, a.label)}><Art kind={a.id} seed={me.seed} palette={look.palette} ratio={1} /></button>)}</div>
    <div className="sgb-row" data-kind="sign" role="group" aria-label="İmza">{SIGNATURES.map((s) => <button key={s.id} type="button" aria-label={s.label} aria-pressed={s.id === look.signature} data-tip={s.label} onClick={() => put("signature", s.id, s.label)}><SignatureView identity={{ ...me, signature: s.id }} /></button>)}</div>
    {crew.length > 0 && <div className="sgb-crew"><b>{fresh}<small> / {crew.length} güncel</small></b><span>{crew.map((x) => <button key={x.id} type="button" aria-label={`${x.name}, ${STATUS[x.status]}`} data-tip={x.name} onClick={() => go(`ekip/${x.id}`)}><i className="sg-dot" data-status={x.status} /></button>)}</span></div>}
  </>
}
export function CompanyLens({ id, onClose }) {
  const [busy, setBusy] = useState(false), ok = MARKS.some((m) => m.companyId === id)
  if (!ok) return null
  const p = pal(brand().companies[id].palette), png = async () => { setBusy(true); try { await savePng(id, p.accent); toast("PNG indi") } finally { setBusy(false) } }
  return (
    <Lens open id={id} title={company(id).short} sub={SHAPES[id].name} mark={<Mark company={id} size={30} color={p.accent} />} onClose={onClose}
      foot={<><Button kind="ink" size="sm" onClick={() => { saveSvg(id, p.accent); toast("SVG indi") }}>SVG</Button><Button size="sm" disabled={busy} onClick={png}>PNG</Button><Button size="sm" tip="Illustrator, InDesign ve Photoshop okur" onClick={() => { saveAse(brand().companies[id].palette); toast("Palet indi") }}>Palet .ase</Button></>}>
      <Body id={id} />
    </Lens>
  )
}
