// Ürünler: Liste (ara, süz, sırala; yanında ürünün özeti), Raf (kartlar) ve Harita (kim düşüyor, kim hızlanıyor). Üçü de aşağı akar.
import { useMemo, useState } from "react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import ChartScatterIcon from "@hugeicons/core-free-icons/ChartScatterIcon"
import GridViewIcon from "@hugeicons/core-free-icons/GridViewIcon"
import LeftToRightListBulletIcon from "@hugeicons/core-free-icons/LeftToRightListBulletIcon"
import { Button, Segmented, Select, pct, usePhone, useRoute, useSize } from "@tyro/ui"
import { More, Pills } from "@tyro/ui/work.jsx"
import { Pic, PicName } from "../look/Pic.jsx"
import { Bar, Card, Export, Hint, Line, None, Page, Section, State, Table, Trend, Up, marks, plus, rangeOf, stateOf, trendOf, useLook, useSift, useUnit } from "../look/parts.jsx"
import { PRODUCTS, openProduct, usePlan } from "../state/index.js"
import { useHints } from "../state/insights.jsx"
import "./Products.css"

const LOOKS = [{ id: "liste", label: "Liste", icon: LeftToRightListBulletIcon }, { id: "raf", label: "Raf", icon: GridViewIcon }, { id: "harita", label: "Harita", icon: ChartScatterIcon }]
const STATES = { Düşüyor: "var(--fv-neg)", "Hedef altı": "var(--fv-bar)", Belirsiz: "var(--fv-bar)", Hızlanıyor: "var(--fv-pos)", Yolunda: "var(--fv-pos)" }, RANK = { kotu: 0, uyari: 1, iyi: 2 }
const SORTS = { dikkat: ["Önce dikkat", (a, b) => RANK[stateOf(a)[0]] - RANK[stateOf(b)[0]] || b.value - a.value], satis: ["En çok satan", (a, b) => b.value - a.value], yillik: ["En hızlı büyüyen", (a, b) => b.yoy - a.yoy], son: ["Son 3 ayda düşen", (a, b) => a.pulse - b.pulse] }

export default function Products() {
  const w = usePlan(), sift = useSift(), { unit, m, f } = useUnit(), [look, setLook] = useLook("urunler", LOOKS), { query, go } = useRoute("ufuk"), [picked, pick] = useState(null), hints = useHints("urunler")
  const word = STATES[query.durum] ? query.durum : null, put = (patch) => go("urunler", { ...query, ...patch }, { replace: true }), sort = SORTS[query.sira] ? query.sira : "dikkat"
  const all = w.products(unit, m, sift.sel.region), inScope = useMemo(() => all.filter(sift.has), [all, sift.q, JSON.stringify(sift.sel)]), rows = useMemo(() => inScope.filter((p) => !word || stateOf(p)[1] === word), [inScope, word]) // eslint-disable-line
  const now = rows.find((p) => p.code === picked) ?? [...rows].sort((a, b) => a.pulse - b.pulse)[0], clear = () => go("urunler", { gorunum: query.gorunum }, { replace: true }), View = { liste: List, raf: Shelf, harita: Chart }[look]
  const columns = [{ title: "Kod", key: "code", width: 12 }, { title: "Ürün", key: "name", width: 36 }, { title: "Aile", key: "family", width: 20 }, { title: "Beklenen", key: "value", format: "#,##0" }, { title: "Yıllık", key: "yoy", format: "0.0%" }, { title: "Son 3 ay", key: "pulse", format: "0.0%" }, { title: "Hedefe göre", key: "gap", format: "#,##0" }, { title: "Durum", get: (p) => stateOf(p)[1], width: 14 }]
  return (
    <Page flow name="Ürünler" sub={rows.length === PRODUCTS.length ? `${rows.length} ürün` : `${rows.length} / ${PRODUCTS.length} ürün`} looks={LOOKS} look={look} onLook={setLook} acts={<Export file="Ürünler" columns={columns} rows={rows} />} hint={<Hint of={hints} />}
      bar={<Bar sift={{ ...sift, clear, dirty: sift.dirty || !!word }} placeholder="Ürün adı ya da kod ara" onProduct={(p) => { sift.setSel({ family: undefined, code: undefined }); pick(p.code); if (look !== "liste") openProduct(p.code, sift.sel.region) }} />}>
      <div className="s2-suz"><Pills label="Durum" value={word} onPick={(x) => put({ durum: x ?? undefined })} items={Object.entries(STATES).map(([s, tone]) => ({ id: s, label: s, tone, n: inScope.filter((p) => stateOf(p)[1] === s).length })).filter((x) => x.n || x.id === word)} />{look === "raf" && <Select label="Sırala" options={Object.entries(SORTS).map(([id, [label]]) => ({ id, label }))} value={sort} onChange={(v) => put({ sira: v === "dikkat" ? undefined : v })} />}</div>
      {rows.length ? <View {...{ w, sift, sel: sift.sel, unit, m, f, rows, now, pick, by: SORTS[sort][1] }} /> : <Card><None onClear={clear} /></Card>}
    </Page>
  )
}

// ── Liste ve ürün paneli ──
/** Ürünün özeti: önce kendisi ve durumu, sonra çizgisi, sonra en zayıf üç bölgesi */
function Side({ w, sift, p, region, unit, m, f }) {
  const sel = { code: p.code, ...(region && { region }) }, months = w.months(sel, unit), band = useMemo(() => rangeOf(w, sel, unit), [w, unit, p.code, region]), zones = [...w.regions("lira", 12, { code: p.code })].sort((a, b) => a.pulse - b.pulse).slice(0, 3), peak = Math.max(...zones.map((r) => Math.abs(r.pulse)), 1e-9), [tone, word] = stateOf(p), open = () => openProduct(p.code, region) // eslint-disable-line
  return (
    <Card className="s2a-yan" light="ozet">
      <button type="button" className="s2a-ust" onClick={open}><Pic code={p.code} s={92} /><span><State t={tone}>{word}</State><b>{p.name}</b><small>{p.family}</small></span></button>
      <p className="s2a-rk"><strong>{f(p.value)}</strong><span>hedefe {plus(f)(p.gap)}</span></p>
      <div className="s2a-gr"><Line months={months} m={m} band={band} days={false} f={f} /></div>
      <h4 data-tip="Son 13 hafta, geçen yıla göre">En zayıf üç bölge</h4>
      <ul className="s2a-bol">{zones.map((r) => <li key={r.region}><button type="button" data-tip="Bölgenin ürünleri" aria-pressed={region === r.region} onClick={() => sift.setSel({ region: region === r.region ? undefined : r.region })}><span>{r.region}</span><i data-t={r.pulse < 0 ? "-" : "+"}><u style={{ width: `${(Math.abs(r.pulse) / peak) * 100}%` }} /></i><Up v={r.pulse} d={0} /></button></li>)}</ul>
      <Button kind="ink" size="lg" onClick={open}>Ürünü aç</Button>
    </Card>
  )
}
function List({ w, sift, sel, unit, m, f, rows, now, pick }) {
  const phone = usePhone(), total = rows.reduce((s, p) => s + p.value, 0)
  return (
    <div className="s2a">
      <Card light="liste">
        <Table label="Ürünler" rows={rows} id={(p) => p.code} picked={phone ? undefined : now.code} onPick={(p) => (phone ? openProduct(p.code, sel.region) : pick(p.code))} sortBy={["value", -1]} columns={[
          { key: "name", title: "Ürün", width: "34%", tel: "64%", render: (p) => <span data-light={`urun-${p.code}`}><PicName p={p} s={38} sub={p.family} /></span> },
          { key: "trend", title: "Seyir", width: "17%", sort: false, render: (p) => <Trend {...trendOf(w, { code: p.code, region: sel.region }, unit)} g={96} /> },
          { key: "value", title: `${m} ay`, right: true, width: "12%", tel: "36%", render: (p) => (phone ? <span className="s2a-d"><b>{f(p.value)}</b><State t={stateOf(p)[0]}>{stateOf(p)[1]}</State></span> : <b>{f(p.value)}</b>) },
          { key: "yoy", title: "Yıllık", right: true, width: "10%", tip: "Geçen yılın aynı aylarına göre", render: (p) => <Up v={p.yoy} /> },
          { key: "pulse", title: "Son 3 ay", right: true, width: "11%", tip: "Son 13 hafta, bir yıl öncesine göre", render: (p) => <Up v={p.pulse} /> },
          { key: "state", title: "Durum", width: "16%", get: (p) => RANK[stateOf(p)[0]] + stateOf(p)[1], render: (p) => { const [t, s] = stateOf(p); return <State t={t}>{s}</State> } },
        ]} />
        <div className="fv-foot"><span>{rows.length} ürün</span><span>Toplam <b>{f(total)}</b></span></div>
      </Card>
      {!phone && <Side {...{ w, sift, p: now, region: sel.region, unit, m, f }} />}
    </div>
  )
}

// ── Raf: ürün kartları ──
const Shelf = ({ w, sel, unit, f, rows, by }) => (
  <div className="s2b">{[...rows].sort(by).map((p) => { const [t, s] = stateOf(p); return (
    <button type="button" key={p.code} data-light={`urun-${p.code}`} onClick={() => openProduct(p.code, sel.region)}>
      <header><Pic code={p.code} s={76} /><State t={t}>{s}</State></header>
      <h3>{p.name}</h3><b>{f(p.value)}</b>
      <Trend {...trendOf(w, { code: p.code, region: sel.region }, unit)} g={224} y={46} w={2} />
    </button>) })}</div>
)

// ── Harita: son üç ay ile gelecek yıl karşı karşıya ──
function Field({ rows, now, onPick, mean, m, f }) {
  const [ref, { w: g, h: y }] = useSize(), phone = usePhone(), L = 62, B = 50, R = 12, T = 32
  const px = rows.map((p) => p.pulse), py = rows.map((p) => p.yoy), x0 = Math.min(-0.06, ...px) - 0.03, x1 = Math.max(0.1, ...px) + 0.04, y0 = Math.min(mean - 0.05, ...py) - 0.025, y1 = Math.max(mean + 0.05, ...py) + 0.03
  const X = (v) => L + ((v - x0) / (x1 - x0)) * (g - L - R), Y = (v) => T + (1 - (v - y0) / (y1 - y0)) * (y - T - B), zero = X(0), avg = Y(mean), top = Math.max(...rows.map((p) => p.value)), two = (n) => n.split(" ").slice(0, 2).join(" ")
  /** İki sözcük; iki ürün aynı başlıyorsa adın sonu */
  const short = (n) => (rows.filter((p) => two(p.name) === two(n)).length > 1 ? n.split(" ").slice(-2).join(" ") : two(n))
  // Ürünler önce birbirini iter, sonra adlar boş yere yazılır: altına, üstüne, yanına; yer yoksa ad yalnız ipucunda
  const spots = useMemo(() => {
    if (!g || !y) return []
    const s = rows.map((p) => ({ p, x: X(p.pulse), y: Y(p.yoy), r: (phone ? 0.62 : 1) * (16 + 28 * Math.sqrt(p.value / top)) })), keep = (o) => { o.x = Math.min(g - R - o.r - 4, Math.max(L + o.r + 4, o.x)); o.y = Math.min(y - B - o.r - (!phone && o.x + o.r > g - R - 140 ? 36 : 4), Math.max(T + o.r + 4, o.y)) }
    for (let k = 0; k < 220; k++) { for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) { const a = s[i], b = s[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, q = (a.r + b.r) * 1.04 + 4 - d; if (q > 0) { a.x -= (dx / d) * q * 0.25; b.x += (dx / d) * q * 0.25; a.y -= (dy / d) * q * 0.25; b.y += (dy / d) * q * 0.25 } } s.forEach(keep) }
    const taken = s.map((o) => [o.x - o.r * 0.8, o.y - o.r * 0.9, o.x + o.r * 0.8, o.y + o.r * 0.9, o]), corner = [[g - R - 150, y - B - 34, g - R, y - B], [g - R - 130, avg - 24, g - R, avg - 2]].map((c) => [...c, null])
    return s.sort((a, b) => b.r - a.r).map((o) => {
      const wide = short(o.p.name).length * 7.3 + 6, tries = [["alt", o.x - wide / 2, o.y + o.r - 2], ["ust", o.x - wide / 2, o.y - o.r - 16], ["sag", o.x + o.r, o.y - 9], ["sol", o.x - o.r - wide, o.y - 9]], spot = phone ? null : tries.find(([, a, b]) => a > L && a + wide < g - R && b > T && b + 18 < y - B && [...taken, ...corner].every((t) => t[4] === o || a + wide < t[0] || a > t[2] || b + 18 < t[1] || b > t[3]))
      if (spot) taken.push([spot[1], spot[2], spot[1] + wide, spot[2] + 18, null])
      return { ...o, side: spot?.[0] }
    })
  }, [rows, g, y, phone]) // eslint-disable-line
  const say = (v) => `${v > 0 ? "+" : ""}${pct(v)}`
  return (
    <div ref={ref} className="fv-cizgi">{g > 0 && y > 0 && <svg width={g} height={y} role="img" aria-label="Ürünlerin son üç ayı ve gelecek dönemi">
      <rect x={L} y={T} width={Math.max(0, zero - L)} height={y - T - B} rx="10" fill="var(--fv-neg-wash)" opacity=".55" /><rect x={zero} y={T} width={Math.max(0, g - R - zero)} height={Math.max(0, avg - T)} rx="10" fill="var(--fv-pos-wash)" opacity=".55" />
      {marks(x1, 5, x0).map((v) => <g key={v}><line x1={X(v)} x2={X(v)} y1={T} y2={y - B} className="fv-izgara" style={Math.abs(v) < 1e-9 ? { stroke: "var(--ty-ink-3)" } : undefined} /><text x={X(v)} y={y - B + 18} textAnchor="middle" className="fv-eks">{say(v)}</text></g>)}
      {marks(y1, 4, y0).map((v) => <g key={v}><line x1={L} x2={g - R} y1={Y(v)} y2={Y(v)} className="fv-izgara" /><text x={L - 9} y={Y(v) + 4} textAnchor="end" className="fv-eks">{say(v)}</text></g>)}
      <line x1={L} x2={g - R} y1={avg} y2={avg} stroke="var(--fv-cast)" strokeDasharray="2 5" strokeWidth="1.600" strokeLinecap="round" />{!phone && <text x={g - R - 10} y={avg - 8} textAnchor="end" className="s2c-ort">ortalama {say(mean)}</text>}
      <text x={L} y={T - 11} className="s2c-bol" data-t="-">Düşen</text><text x={g - R} y={T - 11} textAnchor="end" className="s2c-bol" data-t="+">Hızlanan</text>{!phone && <text x={g - R - 14} y={y - B - 14} textAnchor="end" className="s2c-bol">Yavaş büyüyen</text>}
      <text x={(L + g) / 2} y={y - 8} textAnchor="middle" className="s2c-eks">Son 3 ayda satış değişimi →</text><text transform={`translate(13 ${(y - B) / 2}) rotate(-90)`} textAnchor="middle" className="s2c-eks">Gelecek {m} ay →</text>
    </svg>}
      {spots.map(({ p, x, y: q, r, side }) => <button key={p.code} type="button" className="s2c-top" style={{ left: x - r, top: q - r, width: r * 2, height: r * 2 }} aria-pressed={p.code === now} aria-label={`${p.name}: son 3 ay ${say(p.pulse)}, gelecek ${m} ay ${say(p.yoy)}`} data-tip={`${p.name} · ${f(p.value)} · son 3 ay ${say(p.pulse)}`} onClick={() => onPick(p)}><Pic code={p.code} s={r * 2} />{side && <span data-yer={side}>{short(p.name)}</span>}</button>)}
    </div>
  )
}
const SIDES = { dusen: ["Düşen", (p) => p.pulse < 0, (a, b) => a.pulse - b.pulse], artan: ["Hızlanan", (p) => p.pulse > 0, (a, b) => b.pulse - a.pulse], belirsiz: ["Belirsiz", () => true, (a, b) => b.width - a.width] }
function Chart({ w, sel, unit, m, f, rows }) {
  const [side, setSide] = useState("dusen"), [all, setAll] = useState(false), [, ok, by] = SIDES[side], list = rows.filter(ok).sort(by), { query } = useRoute("ufuk"), open = (p) => openProduct(p.code, sel.region)
  return (
    <>
      <Card className="s2c" name="Hangi ürün nereye gidiyor?" light="harita" side={<span className="s2c-boy"><Pic code={PRODUCTS[0].code} s={18} /><Pic code={PRODUCTS[0].code} s={30} />boyut: satış</span>}><div className="s2c-h"><Field rows={rows} now={query.mercek?.split(".")[0]} onPick={open} mean={w.total(sel.region ? { region: sel.region } : {}, unit, m).yoy} m={m} f={f} /></div></Card>
      <Section name="Öne çıkanlar" note={`${list.length} ürün`} side={<Segmented size="sm" label="Liste" value={side} onChange={(v) => { setSide(v); setAll(false) }} options={Object.entries(SIDES).map(([id, [label]]) => ({ id, label }))} />}>
        <Card>
          <Table key={side} label="Ürünler" rows={all ? list : list.slice(0, 6)} id={(p) => p.code} onPick={open} empty="Bu listede ürün yok"
            columns={[{ key: "name", title: "Ürün", sort: false, width: "40%", tel: "66%", render: (p) => <PicName p={p} s={38} sub={p.family} /> }, { key: "trend", title: "Geçen yıl ve tahmin", sort: false, width: "24%", render: (p) => <Trend {...trendOf(w, { code: p.code, region: sel.region }, unit)} g={176} /> }, side === "belirsiz" ? { key: "width", title: "Aralık", sort: false, right: true, width: "18%", tel: "34%", render: (p) => `±${pct(p.width)}` } : { key: "pulse", title: "Son 3 ay", sort: false, right: true, width: "18%", tel: "34%", render: (p) => <Up v={p.pulse} /> }, { key: "value", title: `${m} ay`, sort: false, right: true, width: "18%", render: (p) => <b>{f(p.value)}</b> }]} />
          {list.length > 6 && !all && <div className="fv-foot"><span>İlk 6 ürün</span><More icon={ArrowRight01Icon} onClick={() => setAll(true)}>Hepsi</More></div>}
        </Card>
      </Section>
    </>
  )
}
