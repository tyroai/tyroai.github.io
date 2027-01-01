// Nedenler: tahmin hangi parçalardan oluşuyor? Tayf (ışık nedenlerine ayrılır), Ay ay (artıran ve azaltan) ve Tablo. Sayfa aşağı akar.
import "../ufuk/ufuk.css"
import { useMemo, useState } from "react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import ChartBarIncreasingIcon from "@hugeicons/core-free-icons/ChartBarIncreasingIcon"
import PrismIcon from "@hugeicons/core-free-icons/PrismIcon"
import Table01Icon from "@hugeicons/core-free-icons/Table01Icon"
import { Button, Icon, go, num, pct, usePhone, useRoute, useSize } from "@tyro/ui"
import { More } from "@tyro/ui/work.jsx"
import { Bar, Big, Card, Export, Key, Page, axis, marks, monAt, monLong, plus, scopeOf, spanText, useLook, useSift, useUnit } from "../look/parts.jsx"
import { MONTHS, N, STONES, aheadOf, inMonth, seriesOf, touches, usePlan, weeksOfMonth } from "../state/index.js"
import { Horizon } from "../ufuk/Horizon.jsx"
import { TONE, layerTotals } from "../ufuk/spectrum.js"
import "./Causes.css"

const LOOKS = [{ id: "tayf", label: "Tayf", icon: PrismIcon }, { id: "aylar", label: "Ay ay", icon: ChartBarIncreasingIcon }, { id: "tablo", label: "Tablo", icon: Table01Icon }]
/** Nedenin sade adı ve işin yapıldığı sayfa */
const INFO = {
  gercek: ["Gerçekleşen", "ufuk", "Genel bakış"],
  duzey: ["Temel satış", "urunler", "Ürünlere bak", { gorunum: "liste" }],
  egilim: ["Eğilim", "urunler", "Ürünlere bak", { gorunum: "harita" }],
  mevsim: ["Mevsim", "mevsim", "Mevsime bak", { gorunum: "isi" }],
  takvim: ["Bayram ve tatil", "mevsim", "Takvimi aç", { gorunum: "takvim" }],
  kampanya: ["Kampanya", "mevsim", "Takvimi aç", { gorunum: "takvim" }],
  fiyat: ["Fiyat", "senaryolar", "Fiyatı dene", { gorunum: "deneme" }],
  duzeltme: ["Düzeltme", "isabet", "Doğruluğa bak"],
}
const BASE = { gercek: "Satışı biten haftalar", duzey: "Hiçbir şey değişmese satılacak" }
const ORDER = ["egilim", "mevsim", "kampanya", "takvim", "fiyat", "duzeltme"]
/** Her nedenin on iki aydaki payı: { key: [12] } */
const byMonth = (w, sel, unit) => w.once(`nedenay${unit}${JSON.stringify(sel)}`, () => Object.fromEntries(w.layers(sel, unit).map((l) => [l.key, MONTHS.map((m) => { let v = 0; for (const [i, f] of weeksOfMonth(m.key)) if (i >= N && i - N < l.v.length) v += l.v[i - N] * f; return v })])))

const DAY = 864e5
/** Ayın içine düşen hareketli gün: { label, days: iş günü } */
const feastIn = (date) => {
  const z = new Date(date.getFullYear(), date.getMonth() + 1, 1), list = STONES.filter((x) => x.key !== "yilbasi").map((x) => { let days = 0; for (let d = Math.max(+x.from, +date); d < Math.min(+x.to, +z); d += DAY) if (new Date(d).getDay() % 6) days++; return { label: x.label, days } })
  return list.reduce((a, b) => (b.days > a.days ? b : a), { days: 0 })
}
/** Nedenin tek cümlelik açıklaması, hesaptan: en çok hangi ayda, ne kadar, neden */
function whyOf({ key, v, months }, { f, m, sum, camps }) {
  const ms = months.slice(0, m), hi = ms.indexOf(Math.max(...ms)), lo = ms.indexOf(Math.min(...ms)), i = v < 0 || ms[hi] <= 0 ? lo : hi, at = inMonth(MONTHS[i].date), much = f(Math.abs(ms[i]))
  if (key === "takvim") { const x = feastIn(MONTHS[lo].date); return x.days ? `${x.label} ${inMonth(MONTHS[lo].date)} ${x.days} iş gününe denk geliyor, ${f(-ms[lo])} azaltıyor.` : `En çok ${inMonth(MONTHS[lo].date)} azaltıyor: ${f(-ms[lo])}.` }
  if (key === "mevsim") return ms[lo] < 0 && ms[hi] > 0 ? `${inMonth(MONTHS[hi].date)} ${f(ms[hi])} ekliyor, ${inMonth(MONTHS[lo].date)} ${f(-ms[lo])} azaltıyor.` : `En çok ${at}: ${much}.`
  if (key === "kampanya") return camps ? `Takvimde ${camps} kampanya var; en güçlüsü ${at} ${much} ekliyor.` : "Takvimde kampanya yok."
  if (key === "egilim") return `Genel gidiş her ay ortalama ${f(Math.abs(v) / m)} ${v < 0 ? "azaltıyor" : "ekliyor"}, tahminin ${pct(Math.abs(v) / sum.mid)} kadarı.`
  return `Etkisi en çok ${at} görülüyor: ${much} ${ms[i] < 0 ? "azaltıyor" : "ekliyor"}.`
}

export default function Causes() {
  const w = usePlan(), sift = useSift(), { sel } = sift, { unit, m, f } = useUnit(), [look, setLook] = useLook("nedenler", LOOKS), { query } = useRoute("ufuk"), [focus, setFocus] = useState(query.neden ?? null), [at, setAt] = useState(null), sum = w.total(sel, unit, m)
  const grid = byMonth(w, sel, unit), rows = useMemo(() => {
    const camps = w.stones(N, N + aheadOf(m)).filter((s) => s.kind === "kampanya" && touches(s.ev, sel)).length
    return layerTotals(w, sel, unit, m).map((r) => ({ ...r, name: INFO[r.key][0], months: grid[r.key] ?? [] })).map((r) => ({ ...r, note: BASE[r.key] ?? whyOf(r, { f, m, sum, camps }) }))
  }, [w, unit, m, JSON.stringify(sel)]) // eslint-disable-line
  const causes = rows.filter((r) => ORDER.includes(r.key) && Math.abs(r.v) > sum.mid * 1e-6).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)), base = rows.filter((r) => !ORDER.includes(r.key)), up = [...causes].sort((a, b) => b.v - a.v)[0], down = [...causes].sort((a, b) => a.v - b.v)[0]
  const say = <span className="nd-say">{up?.v > 0 && <>En çok <b style={{ "--tone": TONE[up.key] }}>{up.name.toLocaleLowerCase("tr")}</b> artırıyor</>}{up?.v > 0 && down?.v < 0 && ", "}{down?.v < 0 && <>en çok <b style={{ "--tone": TONE[down.key] }}>{down.name.toLocaleLowerCase("tr")}</b> azaltıyor</>}</span>
  const columns = [{ title: "Neden", key: "name", width: 20 }, ...MONTHS.slice(0, m).map((x, i) => ({ title: `${monAt(i)} ${x.date.getFullYear()}`, get: (r) => r.months[i], format: "#,##0" })), { title: "Toplam", key: "v", format: "#,##0" }]
  /** Nedenin işi yapıldığı yer, süzgeç yanında */
  const visit = (key) => { const [, page, , more] = INFO[key]; go(page, { ...scopeOf(sel), ...more }) }
  const View = { tayf: Spectrum, aylar: Months, tablo: Grid }[look], shared = { w, sel, unit, m, f, sum, rows, causes, base, focus, setFocus, at, setAt, say, grid, visit }
  return (
    <Page flow name="Nedenler" sub={spanText(m)} looks={LOOKS} look={look} onLook={setLook} acts={<Export file="Nedenler" columns={columns} rows={[...base, ...causes]} />} bar={<Bar sift={sift} />}><View {...shared} /></Page>
  )
}

/** Nedenler listesi: etkisine göre sıralı; basınca yalnız o ışın kalır, altında açıklaması, aylık seyri ve gideceği sayfa açılır */
function Side({ f, sum, causes, base, focus, setFocus, at, title, visit }) {
  const val = (r) => (at == null ? r.v : r.months[at]), list = [...causes].sort((a, b) => Math.abs(val(b)) - Math.abs(val(a))), peak = Math.max(...list.map((r) => Math.abs(val(r))), 1e-9), whole = at == null ? sum.mid : [...base, ...causes].reduce((s, r) => s + (r.months[at] ?? 0), 0)
  return (
    <Card className="nd-yan" name={title} light="nedenler">
      <ul className="nd-list">
        {base.map((r) => <li key={r.key} className="nd-base" data-tip={r.note}><i style={{ "--tone": TONE[r.key] ?? "var(--ty-ink)" }} /><span>{r.name}</span><b>{f(val(r) ?? 0)}</b></li>)}
        {list.map((r) => { const v = val(r), on = focus === r.key, top = Math.max(...r.months.map(Math.abs), 1e-9); return (
          <li key={r.key} data-on={on || undefined} data-quiet={(focus && !on) || undefined} style={{ "--tone": TONE[r.key] }} data-light={`neden-${r.key}`}>
            <button type="button" aria-expanded={on} onClick={() => setFocus(on ? null : r.key)}><i /><span>{r.name}</span><b>{plus(f)(v)}</b><em><u data-t={v < 0 ? "-" : "+"} style={{ width: `${(Math.abs(v) / peak) * 50}%` }} /></em></button>
            {on && <div className="nd-open"><p>{r.note}</p><div className="nd-mini" role="img" aria-label={`${r.name}, aylara göre`}>{r.months.map((x, i) => <span key={i} data-on={i === at || undefined} data-tip={`${monLong(i)} · ${plus(f)(x)}`}><u data-t={x < 0 ? "-" : "+"} style={{ height: `${(Math.abs(x) / top) * 50}%` }} /><small>{monAt(i)[0]}</small></span>)}</div><Button size="sm" onClick={() => visit(r.key)}>{INFO[r.key][2]}<Icon of={ArrowRight01Icon} size={14} /></Button></div>}
          </li>) })}
        <li className="nd-sum"><span>Tahmin</span><b>{f(whole)}</b></li>
      </ul>
    </Card>
  )
}

// ── Tayf: ışık camdan geçer, her nedenin kendi ışını olur ──
function Spectrum(p) {
  const { w, sel, unit, m, f, sum, rows, causes, focus, setFocus, say } = p, phone = usePhone(), [hover, setHover] = useState(null), h = aheadOf(m), past = seriesOf(sel, unit), run = w.run(sel, unit)
  const layers = useMemo(() => w.layers(sel, unit).map((l) => ({ ...l, label: INFO[l.key]?.[0] ?? l.label })), [w, unit, JSON.stringify(sel)]), totals = Object.fromEntries(rows.map((r) => [r.key, r.v])), one = causes.find((r) => r.key === focus) // eslint-disable-line
  return (
    <div className="nd">
      <Card className="nd-ana" light="ufuk" name={<span className="nd-tac">{one ? <><Big>{plus(f)(one.v)}</Big><span className="nd-say"><b style={{ "--tone": TONE[one.key] }}>{one.name.toLocaleLowerCase("tr")}</b> · tahminin {pct(Math.abs(one.v) / sum.mid, 1)} kadarı</span></> : <><Big>{f(sum.mid)}</Big>{say}</>}</span>}>
        <div className="nd-stage"><Horizon past={past} run={run} at={N} back={phone ? Math.min(32, h) : Math.min(40, h)} ahead={h} hover={hover} onHover={setHover} format={f} pad={{ top: 26, bottom: 48, left: 0, right: 0 }} prism={{ layers, was: null, totals, focus: focus && totals[focus] != null ? focus : null, onFocus: setFocus }} /></div>
      </Card>
      <Side {...p} at={null} title="Satışı ne değiştiriyor?" />
    </div>
  )
}

// ── Ay ay: temel satışın üstüne çıkaranlar ve altına çekenler ──
function Diverge({ causes, grid, m, at, setAt, focus, f }) {
  const [ref, { w: g, h: y }] = useSize(), L = 80, B = 30, T = 28, read = (v) => (v ? `${v > 0 ? "+" : ""}${axis(f)(v)}` : "0"), keys = ORDER.filter((k) => causes.some((c) => c.key === k)), net = Array.from({ length: m }, (_, i) => keys.reduce((s, k) => s + grid[k][i], 0))
  const hi = Math.max(...net.map((_, i) => keys.reduce((s, k) => s + Math.max(0, grid[k][i]), 0)), 1e-9) * 1.06, lo = Math.min(...net.map((_, i) => keys.reduce((s, k) => s + Math.min(0, grid[k][i]), 0)), 0) * 1.06, step = (g - L - 10) / m, X = (i) => L + (i + 0.5) * step, Y = (v) => T + ((hi - v) / (hi - lo)) * (y - T - B), wide = Math.min(44, step * 0.56)
  const lines = [...new Set([...marks(hi, 3), ...marks(-lo, 2).map((v) => -v)])].filter((v) => v <= hi && v >= lo)
  return (
    <div ref={ref} className="fv-cizgi">{g > 0 && y > 0 && <svg width={g} height={y} role="img" aria-label="Aylara göre satışı artıran ve azaltan nedenler">
      <rect x={X(at) - step / 2 + 2} width={step - 4} y={2} height={y - 4} rx="12" fill="var(--fv-wash)" />
      {lines.map((v) => <g key={v}><line x1={L} x2={g - 10} y1={Y(v)} y2={Y(v)} className="fv-izgara" /><text x={L - 10} y={Y(v) + 4} textAnchor="end" className="fv-eks">{read(v)}</text></g>)}
      {net.map((t, i) => { let a = 0, b = 0; return <g key={i}><g opacity={i === at ? 1 : 0.5} style={{ transition: "opacity 200ms" }}>{keys.map((k) => { const v = grid[k][i], from = v < 0 ? b : a, to = from + v; if (v < 0) b = to; else a = to; const q = Math.abs(Y(from) - Y(to)); return q > 0.6 && <rect key={k} x={X(i) - wide / 2} width={wide} y={Math.min(Y(from), Y(to)) + 0.75} height={Math.max(0.8, q - 1.5)} rx={Math.min(4, q / 2)} fill={TONE[k]} opacity={focus && focus !== k ? 0.16 : 1} style={{ transition: "opacity 200ms" }} /> })}
        {!focus && <line x1={X(i) - wide / 2 - 5} x2={X(i) + wide / 2 + 5} y1={Y(t)} y2={Y(t)} stroke="var(--ty-ink)" strokeWidth="2.400" strokeLinecap="round" />}</g>
        {i === at && <text x={Math.min(g - 44, Math.max(L + 34, X(i)))} y={Y(a) - 9} textAnchor="middle" className="nd-net">{plus(f)(focus ? grid[focus]?.[i] ?? 0 : t)}</text>}
        <text x={X(i)} y={y - 9} textAnchor="middle" className="fv-eks" data-on={i === at || undefined}>{(g - L) / m < 26 ? monAt(i)[0] : monAt(i)}</text></g> })}
      <line x1={L} x2={g - 10} y1={Y(0)} y2={Y(0)} stroke="var(--ty-ink-3)" />
    </svg>}
      {g > 0 && <div className="fv-hits" style={{ left: L, right: 10 }}>{net.map((t, i) => <button key={i} type="button" aria-pressed={i === at} aria-label={`${monLong(i)}: temel satışa göre ${plus(f)(t)}`} data-tip={`${monLong(i)} · temel satışa göre ${plus(f)(t)}`} onClick={() => setAt(i)} />)}</div>}
    </div>
  )
}
function Months(p) {
  const { m, f, causes, grid, focus, setFocus, at, setAt, say, sum } = p, net = Array.from({ length: m }, (_, i) => Math.abs(causes.reduce((s, c) => s + c.months[i], 0))), on = at == null || at >= m ? net.indexOf(Math.max(...net)) : at
  return (
    <div className="nd">
      <Card className="nd-ana" light="ufuk" name={<span className="nd-tac"><Big>{f(sum.mid)}</Big>{say}</span>} side={<Key items={[["Hepsi birlikte", "centik", "var(--ty-ink)"]]} />}>
        <div className="nd-stage"><Diverge {...{ causes, grid, m, at: on, setAt, focus, f }} /></div>
      </Card>
      <Side {...p} at={on} title={`${monLong(on)} ${MONTHS[on].date.getFullYear()}`} />
    </div>
  )
}

// ── Tablo: neden ve ay, renk işaretine göre. Satıra basınca başlık o nedeni anlatır ──
function Grid({ m, f, unit, causes, base, sum, focus, setFocus, say, visit }) {
  const peak = Math.max(...causes.flatMap((c) => c.months.slice(0, m).map(Math.abs)), 1e-9), all = [...base, ...causes], read = (v) => plus(f)(v), k = unit === "lira" ? 1e6 : null, cell = (v) => (Math.abs(v) < (k ?? 1) * 0.05 ? "·" : k ? `${v > 0 ? "+" : ""}${num(v / k, Math.abs(v) < 1e7 ? 1 : 0)}` : read(v)), tint = (v) => `color-mix(in oklab, var(${v < 0 ? "--fv-neg" : "--fv-pos"}) ${Math.round((Math.abs(v) / peak) ** 0.7 * 46)}%, var(--ty-paper))`, one = causes.find((r) => r.key === focus)
  return (
    <Card className="nd-tab" light="ufuk" name={one ? <span className="nd-say"><b style={{ "--tone": TONE[one.key] }}>{one.name}</b> · {one.note}</span> : say} side={one ? <More icon={ArrowRight01Icon} onClick={() => visit(one.key)}>{INFO[one.key][2]}</More> : k && <span className="ty-s ty-3">milyon ₺</span>}><div className="nd-kay"><table>
      <thead><tr><th scope="col">Neden</th>{MONTHS.slice(0, m).map((x, i) => <th key={x.key} scope="col">{monAt(i)}</th>)}<th scope="col">Toplam</th></tr></thead>
      <tbody>
        {base.map((r) => <tr key={r.key} className="nd-zemin" data-tip={r.note}><th scope="row"><span><i style={{ "--tone": TONE[r.key] ?? "var(--ty-ink)" }} />{r.name}</span></th>{Array.from({ length: m }, (_, i) => <td key={i}><span>{r.months[i] == null ? "" : k ? num(r.months[i] / k) : f(r.months[i])}</span></td>)}<td><b>{f(r.v)}</b></td></tr>)}
        {causes.map((r) => <tr key={r.key} data-on={focus === r.key || undefined} onClick={() => setFocus(focus === r.key ? null : r.key)}><th scope="row"><button type="button" aria-pressed={focus === r.key}><span><i style={{ "--tone": TONE[r.key] }} />{r.name}</span></button></th>{r.months.slice(0, m).map((v, i) => <td key={i} data-tip={`${monLong(i)} · ${r.name} ${read(v)}`}><span style={{ background: tint(v) }}>{cell(v)}</span></td>)}<td><b>{read(r.v)}</b></td></tr>)}
      </tbody>
      <tfoot><tr><th scope="row">Tahmin</th>{Array.from({ length: m }, (_, i) => { const v = all.reduce((s, r) => s + (r.months[i] ?? 0), 0); return <td key={i}><span>{k ? num(v / k) : f(v)}</span></td> })}<td><b>{f(sum.mid)}</b></td></tr></tfoot>
    </table></div></Card>
  )
}
