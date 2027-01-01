// Ürünler: Liste (ara, süz, sırala; satırda ürünün özeti), Raf (kartlar) ve Harita (kim düşüyor, kim hızlanıyor).
import { useMemo, useState } from "react"
import ChartScatterIcon from "@hugeicons/core-free-icons/ChartScatterIcon"
import GridViewIcon from "@hugeicons/core-free-icons/GridViewIcon"
import LeftToRightListBulletIcon from "@hugeicons/core-free-icons/LeftToRightListBulletIcon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { Button, Icon, Segmented, Select, day, pct, toast, usePhone, useRoute, useSize } from "@tyro/ui"
import { Pic, PicName } from "../look/Pic.jsx"
import { Bar, Card, Export, Line, None, Page, State, Table, Trend, Up, marks, plus, rangeOf, stateOf, trendOf, useLook, useSift, useUnit } from "../look/parts.jsx"
import { ALL, FAMILIES, PRODUCTS, addEvent, bestWeek, openProduct, usePlan } from "../state/index.js"
import "./Products.css"

const LOOKS = [{ id: "liste", label: "Liste", icon: LeftToRightListBulletIcon }, { id: "raf", label: "Raf", icon: GridViewIcon }, { id: "harita", label: "Harita", icon: ChartScatterIcon }]
const STATES = ["Düşüyor", "Hedef altı", "Belirsiz", "Hızlanıyor", "Yolunda"], RANK = { kotu: 0, uyari: 1, iyi: 2 }
const SORTS = { dikkat: ["Önce dikkat", (a, b) => RANK[stateOf(a)[0]] - RANK[stateOf(b)[0]] || b.value - a.value], satis: ["En çok satan", (a, b) => b.value - a.value], yillik: ["En hızlı büyüyen", (a, b) => b.yoy - a.yoy], son: ["Son 3 ayda düşen", (a, b) => a.pulse - b.pulse] }

export default function Products() {
  const w = usePlan(), sift = useSift(), { unit, m, f } = useUnit(), [look, setLook] = useLook("urunler", LOOKS), { query, go } = useRoute("ufuk"), [picked, pick] = useState(null)
  const word = STATES.includes(query.durum) ? query.durum : null, put = (patch) => go("urunler", { ...query, ...patch }, { replace: true }), sort = SORTS[query.sira] ? query.sira : "dikkat"
  const all = w.products(unit, m, sift.sel.region), inScope = useMemo(() => all.filter(sift.has), [all, sift.q, JSON.stringify(sift.sel)]), rows = useMemo(() => inScope.filter((p) => !word || stateOf(p)[1] === word), [inScope, word]) // eslint-disable-line
  const now = rows.find((p) => p.code === picked) ?? [...rows].sort((a, b) => a.pulse - b.pulse)[0], clear = () => go("urunler", { gorunum: query.gorunum }, { replace: true }), View = { liste: List, raf: Shelf, harita: Chart }[look]
  const columns = [{ title: "Kod", key: "code", width: 12 }, { title: "Ürün", key: "name", width: 36 }, { title: "Aile", key: "family", width: 20 }, { title: "Beklenen", key: "value", format: "#,##0" }, { title: "Yıllık", key: "yoy", format: "0.0%" }, { title: "Son 3 ay", key: "pulse", format: "0.0%" }, { title: "Hedefe göre", key: "gap", format: "#,##0" }, { title: "Durum", get: (p) => stateOf(p)[1], width: 14 }]
  return (
    <Page name="Ürünler" sub={rows.length === PRODUCTS.length ? `${rows.length} ürün` : `${rows.length} / ${PRODUCTS.length} ürün`} looks={LOOKS} look={look} onLook={setLook} acts={<Export file="Ürünler" columns={columns} rows={rows} />}
      bar={<Bar sift={{ ...sift, clear, dirty: sift.dirty || !!word }} placeholder="Ürün adı ya da kod ara" show={look === "raf" ? ["bolge"] : ["aile", "bolge"]} onProduct={(p) => { sift.setSel({ family: undefined, code: undefined }); pick(p.code); if (look === "raf") openProduct(p.code, sift.sel.region) }}
        extra={look === "raf" ? <Select label="Sırala" options={Object.entries(SORTS).map(([id, [label]]) => ({ id, label }))} value={sort} onChange={(v) => put({ sira: v === "dikkat" ? undefined : v })} /> : <Select label="Durum" all="Bütün durumlar" options={STATES} value={word} onChange={(v) => put({ durum: v ?? undefined })} />} />}>
      {rows.length || look === "raf" ? <View {...{ w, sift, sel: sift.sel, unit, m, f, rows, inScope, now, pick, word, put, clear, by: SORTS[sort][1] }} /> : <Card><None onClear={clear} /></Card>}
    </Page>
  )
}

// ── Liste ve ürün paneli ──
/** Ürünün özeti: nereye gidiyor, hangi bölge çekiyor, ne yapılabilir */
function Side({ w, p, region, unit, m, f }) {
  const sel = { code: p.code, ...(region && { region }) }, months = w.months(sel, unit), band = useMemo(() => rangeOf(w, sel, unit), [w, unit, p.code, region]), zones = [...w.regions("lira", 12, { code: p.code })].sort((a, b) => a.pulse - b.pulse), peak = Math.max(...zones.map((r) => Math.abs(r.pulse)), 1e-9), [tone, word] = stateOf(p), low = region ? zones.find((r) => r.region === region) : zones[0] // eslint-disable-line
  const campaign = () => { const where = low.pulse < -0.05 || region ? low.region : undefined, week = bestWeek(w, { code: p.code, region: where }); toast(`Kampanya ${day(ALL[week])} haftasına kondu`, { undo: addEvent({ kind: "kampanya", name: where ? `${where} atağı` : "Ürün kampanyası", code: p.code, region: where, week, len: 3 }).undo }) }
  return (
    <Card className="s2a-yan" light="ozet">
      <div className="s2a-ust"><Pic code={p.code} s={76} /><div><small>{p.code} · {p.family}</small><h3>{p.name}</h3><State t={tone}>{word}</State></div></div>
      <div className="s2a-rk"><div><label>{m} ay</label><b>{f(p.value)}</b></div><div><label>Hedefe göre</label><b>{plus(f)(p.gap)}</b></div><div><label data-tip="Tahmin bu kadar yukarı ya da aşağı çıkabilir">Aralık</label><b>±{pct(p.width)}</b></div></div>
      <div className="s2a-gr"><Line months={months} m={m} band={band} days={false} f={f} /></div>
      <h4>Bölgeler, son 3 ay</h4>
      <ul className="fv-iki">{zones.map((r) => <li key={r.region}><span>{r.region}</span><i data-t={r.pulse < 0 ? "-" : "+"}><u style={{ width: `${(Math.abs(r.pulse) / peak) * 50}%` }} /></i><Up v={r.pulse} d={0} /></li>)}</ul>
      <div className="s2a-alt"><Button kind="ink" onClick={campaign}>{low.pulse < -0.05 ? `${low.region} için kampanya` : "Kampanya kur"}</Button><Button onClick={() => openProduct(p.code, region)}>Ürünü aç</Button></div>
    </Card>
  )
}
function List({ w, sel, unit, m, f, rows, now, pick }) {
  const phone = usePhone(), total = rows.reduce((s, p) => s + p.value, 0)
  return (
    <div className="s2a">
      <Card light="liste">
        <Table label="Ürünler" rows={rows} id={(p) => p.code} picked={now.code} onPick={(p) => (phone ? openProduct(p.code, sel.region) : pick(p.code))} sortBy={["value", -1]} columns={[
          { key: "name", title: "Ürün", width: "33%", render: (p) => <span data-light={`urun-${p.code}`}><PicName p={p} /></span> },
          { key: "trend", title: "Geçen yıl ve tahmin", width: "18%", sort: false, render: (p) => <Trend {...trendOf(w, { code: p.code, region: sel.region }, unit)} g={118} /> },
          { key: "value", title: `${m} ay`, right: true, width: "12%", render: (p) => <b>{f(p.value)}</b> },
          { key: "yoy", title: "Yıllık", right: true, width: "10%", tip: "Geçen yılın aynı aylarına göre", render: (p) => <Up v={p.yoy} /> },
          { key: "pulse", title: "Son 3 ay", right: true, width: "11%", tip: "Son 13 haftada satılan miktar, bir yıl öncesine göre", render: (p) => <Up v={p.pulse} /> },
          { key: "state", title: "Durum", width: "16%", get: (p) => RANK[stateOf(p)[0]] + stateOf(p)[1], render: (p) => { const [t, s] = stateOf(p); return <State t={t}>{s}</State> } },
        ]} />
        <div className="fv-foot"><span>{rows.length} ürün</span><span>Toplam <b>{f(total)}</b></span></div>
      </Card>
      {!phone && <Side {...{ w, p: now, region: sel.region, unit, m, f }} />}
    </div>
  )
}

// ── Raf: solda sayılı süzgeç, sağda ürün kartları ──
const Tick = ({ on, onClick, pic, children, n }) => <li><button type="button" aria-pressed={on} disabled={!n && !on} onClick={onClick}><i className="fv-kutu">{on && <Icon of={Tick02Icon} size={12} weight={2.6} />}</i>{pic}<span>{children}</span><b>{n}</b></button></li>
function Shelf({ w, sift, sel, unit, f, rows, inScope, word, put, clear, by }) {
  const familyOf = w.products(unit, 12, sel.region).filter((p) => sift.hit(p.code, p.name, p.family)), list = [...rows].sort(by)
  return (
    <div className="s2b">
      <aside aria-label="Süzgeç">
        <h4>Durum</h4><ul>{STATES.map((s) => <Tick key={s} on={word === s} n={inScope.filter((p) => stateOf(p)[1] === s).length} onClick={() => put({ durum: word === s ? undefined : s })}>{s}</Tick>)}</ul>
        <h4>Aile</h4><ul>{FAMILIES.map((x) => <Tick key={x} on={sel.family === x} n={familyOf.filter((p) => p.family === x).length} pic={<Pic family={x} s={20} />} onClick={() => sift.setSel({ family: sel.family === x ? undefined : x, code: undefined })}>{x}</Tick>)}</ul>
      </aside>
      {list.length ? <div className="s2b-raf">{list.map((p) => { const [t, s] = stateOf(p); return (
        <button type="button" key={p.code} data-light={`urun-${p.code}`} onClick={() => openProduct(p.code, sel.region)}>
          <header><Pic code={p.code} s={62} /><State t={t}>{s}</State></header>
          <h3>{p.name}</h3>
          <p><b>{f(p.value)}</b></p><dl><div><dt>Yıllık</dt><dd><Up v={p.yoy} /></dd></div><div><dt>Son 3 ay</dt><dd><Up v={p.pulse} /></dd></div></dl>
          <Trend {...trendOf(w, { code: p.code, region: sel.region }, unit)} g={204} y={44} w={2} />
        </button>) })}</div> : <None onClear={clear} />}
    </div>
  )
}

// ── Harita: son üç ay ile gelecek yıl karşı karşıya ──
function Field({ rows, now, pick, mean, m, f }) {
  const [ref, { w: g, h: y }] = useSize(), phone = usePhone(), L = 52, B = 44, R = 16, T = 14
  const px = rows.map((p) => p.pulse), py = rows.map((p) => p.yoy), x0 = Math.min(-0.06, ...px) - 0.03, x1 = Math.max(0.1, ...px) + 0.04, y0 = Math.min(mean - 0.05, ...py) - 0.025, y1 = Math.max(mean + 0.05, ...py) + 0.03
  const X = (v) => L + ((v - x0) / (x1 - x0)) * (g - L - R), Y = (v) => T + (1 - (v - y0) / (y1 - y0)) * (y - T - B), zero = X(0), avg = Y(mean), top = Math.max(...rows.map((p) => p.value))
  const named = useMemo(() => { const by = (k, d, n) => [...rows].sort((a, b) => (a[k] - b[k]) * d).slice(0, n).map((p) => p.code); return new Set([...by("pulse", 1, 2), ...by("pulse", -1, 2), ...by("yoy", 1, 2), ...by("yoy", -1, 2), ...by("width", -1, 1)]) }, [rows])
  const spots = useMemo(() => {
    if (!g || !y) return []
    const s = rows.map((p) => ({ p, x: X(p.pulse), y: Y(p.yoy), r: (phone ? 0.62 : 1) * (15 + 27 * Math.sqrt(p.value / top)) }))
    for (let k = 0; k < 160; k++) for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) { const a = s[i], b = s[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, q = (a.r + b.r) * (named.has(a.p.code) || named.has(b.p.code) ? 1.14 : 0.98) - d; if (q > 0) { a.x -= (dx / d) * q * 0.25; b.x += (dx / d) * q * 0.25; a.y -= (dy / d) * q * 0.25; b.y += (dy / d) * q * 0.25 } }
    return s.map((o) => ({ ...o, x: Math.min(g - R - o.r, Math.max(L + o.r, o.x)), y: Math.min(y - B - o.r, Math.max(T + o.r, o.y)) })).sort((a, b) => b.r - a.r)
  }, [rows, g, y, phone]) // eslint-disable-line
  const say = (v) => `${v > 0 ? "+" : ""}${pct(v)}`, short = (n) => n.split(" ").slice(0, 2).join(" ")
  return (
    <div ref={ref} className="fv-cizgi">{g > 0 && y > 0 && <svg width={g} height={y} role="img" aria-label="Ürünlerin son üç ayı ve gelecek dönemi">
      <rect x={L} y={T} width={Math.max(0, zero - L)} height={y - T - B} fill="var(--fv-neg-wash)" opacity=".6" /><rect x={zero} y={T} width={Math.max(0, g - R - zero)} height={Math.max(0, avg - T)} fill="var(--fv-pos-wash)" opacity=".6" />
      {marks(x1, 5, x0).map((v) => <g key={v}><line x1={X(v)} x2={X(v)} y1={T} y2={y - B} className="fv-izgara" style={Math.abs(v) < 1e-9 ? { stroke: "var(--ty-ink-3)" } : undefined} /><text x={X(v)} y={y - B + 18} textAnchor="middle" className="fv-eks">{say(v)}</text></g>)}
      {marks(y1, 4, y0).map((v) => <g key={v}><line x1={L} x2={g - R} y1={Y(v)} y2={Y(v)} className="fv-izgara" /><text x={L - 9} y={Y(v) + 4} textAnchor="end" className="fv-eks">{say(v)}</text></g>)}
      <line x1={L} x2={g - R} y1={avg} y2={avg} stroke="var(--fv-cast)" strokeDasharray="2 5" strokeWidth="1.600" strokeLinecap="round" /><text x={g - 22} y={avg - 8} textAnchor="end" className="s2c-ort">ortalama {say(mean)}</text>
      <text x={L + 12} y={36} className="s2c-bol" data-t="-">Düşen</text><text x={g - 28} y={36} textAnchor="end" className="s2c-bol" data-t="+">Hızlanan</text><text x={g - 28} y={y - B - 14} textAnchor="end" className="s2c-bol">Yavaş büyüyen</text>
      <text x={(L + g) / 2} y={y - 5} textAnchor="middle" className="fv-gunad">Son 3 ayda satış değişimi →</text><text transform={`translate(11 ${(y - B) / 2 + 60}) rotate(-90)`} className="fv-gunad">Gelecek {m} ay →</text>
    </svg>}
      {spots.map(({ p, x, y: q, r }) => <button key={p.code} type="button" className="s2c-top" style={{ left: x - r, top: q - r, width: r * 2, height: r * 2 }} aria-pressed={p.code === now.code} aria-label={`${p.name}: son 3 ay ${say(p.pulse)}, gelecek ${m} ay ${say(p.yoy)}`} data-tip={`${p.name} · ${f(p.value)} · son 3 ay ${say(p.pulse)}`} onClick={() => pick(p.code)} onDoubleClick={() => openProduct(p.code)}><Pic code={p.code} s={r * 2} />{!phone && (named.has(p.code) || p.code === now.code) && <span>{short(p.name)}</span>}</button>)}
    </div>
  )
}
const SIDES = { dusen: ["Düşen", (p) => p.pulse < 0, ["pulse", 1]], artan: ["Hızlanan", (p) => p.pulse > 0, ["pulse", -1]], belirsiz: ["Belirsiz", () => true, ["width", -1]] }
function Chart({ w, sel, unit, m, f, rows, now, pick }) {
  const [side, setSide] = useState("dusen"), [, ok, sortBy] = SIDES[side]
  return (
    <div className="s2c">
      <Card name="Hangi ürün nereye gidiyor?" light="harita" side={<span className="s2c-boy"><Pic code={PRODUCTS[0].code} s={18} /><Pic code={PRODUCTS[0].code} s={30} />boyut: satış</span>}><div className="s2c-h"><Field rows={rows} now={now} pick={pick} mean={w.total(sel.region ? { region: sel.region } : {}, unit, m).yoy} m={m} f={f} /></div></Card>
      <Card side={<Segmented size="sm" label="Liste" value={side} onChange={setSide} options={Object.entries(SIDES).map(([id, [label]]) => ({ id, label }))} />}>
        <Table key={side} dense label="Ürünler" rows={rows.filter(ok)} id={(p) => p.code} picked={now.code} onPick={(p) => pick(p.code)} sortBy={sortBy} empty="Bu listede ürün yok"
          columns={[{ key: "name", title: "Ürün", width: "56%", render: (p) => <PicName p={p} s={30} /> }, side === "belirsiz" ? { key: "width", title: "Aralık", right: true, width: "21%", render: (p) => `±${pct(p.width)}` } : { key: "pulse", title: "Son 3 ay", right: true, width: "21%", render: (p) => <Up v={p.pulse} /> }, { key: "value", title: `${m} ay`, right: true, width: "23%", render: (p) => <b>{f(p.value)}</b> }]} />
        <div className="fv-foot s2c-sec"><PicName p={now} s={28} sub={`son 3 ay ${now.pulse > 0 ? "+" : ""}${pct(now.pulse)}`} /><Button size="sm" kind="ink" onClick={() => openProduct(now.code, sel.region)}>Ürünü aç</Button></div>
      </Card>
    </div>
  )
}
