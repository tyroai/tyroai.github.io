// Genel bakış: aynı tahmin üç görünümde. Pano (rakamlar ve liste), Ay ay (aya bas, nedenini gör), Yol (geçen yıldan hedefe).
import { useMemo, useState } from "react"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import DashboardSquare01Icon from "@hugeicons/core-free-icons/DashboardSquare01Icon"
import Stairs01Icon from "@hugeicons/core-free-icons/Stairs01Icon"
import { Button, Orb, Segmented, day, go, pct, toast, usePhone, useSize } from "@tyro/ui"
import { Pic, PicName } from "../look/Pic.jsx"
import { Jobs, jobsOf } from "../look/jobs.jsx"
import { Bar, Big, Card, DAYS, Export, Goal, KEY, Key, Line, None, Page, Rows, State, Table, Trend, Up, axis, familyState, marks, monAt, monLong, plus, rangeOf, spanText, stateOf, trendOf, useLook, useSift, useUnit } from "../look/parts.jsx"
import { FAMILIES, MONTHS, PRODUCTS, REGIONS, editCells, fillMonth, followCalendar, kurban, openProduct, store, usePlan, weeksOfMonth } from "../state/index.js"
import "./Overview.css"

const LOOKS = [{ id: "pano", label: "Pano", icon: DashboardSquare01Icon }, { id: "aylar", label: "Ay ay", icon: Calendar03Icon }, { id: "yol", label: "Hedefe yol", icon: Stairs01Icon }]

/** Süzgecin altındaki satırlar: aile seçiliyse ürünleri, değilse aileler */
function useRows(w, sift, unit, m) {
  const { sel, has, hit } = sift
  return useMemo(() => {
    const items = w.products(unit, m, sel.region)
    if (sel.family || sel.code) return { kind: "urun", rows: items.filter(has).map((p) => ({ ...p, id: p.code, pic: { code: p.code } })) }
    return { kind: "aile", rows: w.families(unit, m, sel.region).filter((x) => hit(x.family) || items.some((p) => p.family === x.family && has(p))).map((x) => ({ ...x, id: x.family, name: x.family, pic: { family: x.family } })) }
  }, [w, unit, m, JSON.stringify(sel), sift.q]) // eslint-disable-line
}

export default function Overview() {
  const w = usePlan(), sift = useSift(), { unit, m, f } = useUnit(), [look, setLook] = useLook("ufuk", LOOKS), { kind, rows } = useRows(w, sift, unit, m), View = { pano: Board, aylar: Months, yol: Path }[look]
  const columns = [{ title: kind === "aile" ? "Aile" : "Ürün", key: "name", width: 34 }, { title: "Beklenen", key: "value", format: "#,##0" }, { title: "Hedef", key: "target", format: "#,##0" }, { title: "Geçen yıl", key: "last", format: "#,##0" }, { title: "Yıllık", key: "yoy", format: "0.0%" }]
  return (
    <Page name="Genel bakış" sub={spanText(m)} looks={LOOKS} look={look} onLook={setLook} acts={<><Export file="Genel bakış" columns={columns} rows={rows} /><Button kind="ink" onClick={() => go("plan")}>Planı aç</Button></>} bar={<Bar sift={sift} />}>
      <View {...{ w, sift, sel: sift.sel, unit, m, f, kind, rows, setLook }} />
    </Page>
  )
}
const size = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v))
/** Hedefe göre en geride kalan ay */
const worst = (ms) => ms.reduce((b, x, i) => ((x.value - x.target) / x.target < (ms[b].value - ms[b].target) / ms[b].target ? i : b), 0)
const Gap = ({ v, f }) => (v < 0 ? <State t="kotu">{f(v)}</State> : <State t="iyi">{plus(f)(v)}</State>)

// ── Pano: dört rakam, bir çizgi, altında sıralanan liste ──
function Board({ w, sift, sel, unit, m, f, kind, rows }) {
  const t = w.total(sel, unit, m), o = w.measures(sel, m), months = w.months(sel, unit), band = useMemo(() => rangeOf(w, sel, unit), [w, unit, JSON.stringify(sel)]) // eslint-disable-line
  const phone = usePhone(), [at, setAt] = useState(null), on = at == null || at >= m ? (phone || innerWidth < 1320 ? null : worst(months.slice(0, m))) : at, ten = Math.round(t.odds * 10)
  const columns = [
    { key: "name", title: kind === "aile" ? "Aile" : "Ürün", width: "24%", render: (r) => (kind === "aile" ? <PicName p={r} s={30} sub={null} /> : <PicName p={r} s={30} />) },
    { key: "trend", title: "Geçen yıl ve tahmin", width: "17%", sort: false, render: (r) => <Trend {...trendOf(w, size({ ...sel, ...r.pic }), unit)} g={150} y={28} /> },
    { key: "value", title: "Beklenen", right: true, width: "12%", render: (r) => <b>{f(r.value)}</b> },
    { key: "yoy", title: "Geçen yıla göre", right: true, width: "13%", render: (r) => <Up v={r.yoy} /> },
    { key: "gap", title: "Hedefe göre", right: true, width: "12%", render: (r) => plus(f)(r.gap) },
    { key: "way", title: "Hedef yolu", width: "11%", get: (r) => r.value / r.target, render: (r) => <Goal v={r.value} h={r.target} /> },
    { key: "state", title: "Durum", width: "11%", get: (r) => (kind === "aile" ? familyState : stateOf)(r)[1], render: (r) => { const [tone, word] = (kind === "aile" ? familyState : stateOf)(r); return <State t={tone}>{word}</State> } },
  ]
  return (
    <div className="s1a">
      <div className="fv-kpi" data-light="rakam">
        <div><label>Beklenen satış</label><Big>{f(t.mid)}</Big><p><Up v={t.yoy} /> geçen yıla göre</p></div>
        <div><label>Hedefe göre</label><Big>{plus(f)(t.gap)}</Big><p><span style={{ width: "6.5rem", display: "inline-flex" }}><Goal v={t.mid} h={t.target} full={1.06} /></span>{pct(t.mid / t.target)}</p></div>
        <div><label>Beklenen kâr</label><Big>{f.lira(o.kar)}</Big><p>marj {pct(o.marj, 1)}</p></div>
        <div><label>Hedefi tutturma ihtimali</label><strong>{pct(t.odds)}</strong><p><span className="s1-on" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} data-d={i < ten || undefined} />)}</span>{ten} / 10</p></div>
      </div>
      <Card name="Aylık satış" side={<Key items={[KEY.past, KEY.cast, KEY.band, KEY.goal]} />} light="gelecek">
        <Line months={months} m={m} band={band} at={on} onAt={setAt} f={f} card={(i) => { const x = months[i], d = x.value - x.target; return <><h4>{monLong(i)} {x.date.getFullYear()}</h4><Rows items={[["Tahmin", f(x.value), "t"], ["Hedef", f(x.target), "h"], ["Geçen yıl", f(x.last), "g"]]} /><p className="s1-alt" data-t={d < 0 ? "-" : "+"}>Hedefin {f(Math.abs(d))} {d < 0 ? "altında" : "üstünde"}</p></> }} />
      </Card>
      <Card name={kind === "aile" ? "Ürün aileleri" : "Ürünler"} side={<span className="ty-s ty-3">{rows.length} {kind === "aile" ? "aile" : "ürün"}</span>} light="raf">
        {rows.length ? <Table dense label="Aileler ve ürünler" rows={rows} columns={columns} sortBy={["value", -1]} onPick={(r) => (kind === "aile" ? sift.setSel({ family: r.family, code: undefined }) : openProduct(r.code, sel.region))} /> : <None onClear={sift.clear} />}
      </Card>
    </div>
  )
}

// ── Ay ay: aya bas, sağdaki panel o ayı anlatsın ──
function Columns({ months, m, on, onPick, f }) {
  const [ref, { w: g, h: y }] = useSize(), ms = months.slice(0, m), L = 68, B = 46, T = 26, top = Math.max(...ms.map((x) => Math.max(x.target, x.value, x.last))) * 1.06, step = (g - L - 8) / m, X = (i) => L + (i + 0.5) * step, Y = (v) => T + (1 - v / top) * (y - T - B), wide = Math.min(36, step * 0.46), read = axis(f)
  return (
    <div ref={ref} className="fv-cizgi">{g > 0 && y > 0 && <svg width={g} height={y} role="img" aria-label="Aylara göre tahmin, hedef ve geçen yıl">
      <rect x={X(on) - step / 2 + 2} width={step - 4} y={6} height={y - 12} rx="12" fill="var(--fv-wash)" />
      {marks(top, 4).map((v) => <g key={v}><line x1={L} x2={g - 8} y1={Y(v)} y2={Y(v)} className="fv-izgara" /><text x={L - 10} y={Y(v) + 4} textAnchor="end" className="fv-eks">{read(v)}</text></g>)}
      {ms.map((x, i) => { const d = x.value - x.target, bad = d < -x.target * 0.03, c = X(i); return <g key={x.key}>
        <rect x={c - wide / 2 - 9} y={Y(x.last)} width={wide} height={Math.max(0, Y(0) - Y(x.last))} rx="5" fill="var(--fv-rest)" />
        <rect x={c - wide / 2 + 3} y={Y(x.value)} width={wide} height={Math.max(0, Y(0) - Y(x.value))} rx="5" fill={i === on ? "var(--fv-cast)" : "var(--fv-bar)"} />
        <line x1={c - wide / 2 - 3} x2={c + wide / 2 + 9} y1={Y(x.target)} y2={Y(x.target)} stroke="var(--ty-ink)" strokeWidth="2.400" strokeLinecap="round" />
        {bad && step > 46 && <text x={c + 3} y={Y(Math.max(x.target, x.value)) - 10} textAnchor="middle" className="s1-kotu">{f(d)}</text>}
        <text x={c} y={Y(0) + 19} textAnchor="middle" className="fv-eks" data-on={i === on || undefined}>{step < 26 ? monAt(i)[0] : monAt(i)}</text></g> })}
      {DAYS.filter((t) => t.a < m).map((t) => { const a = X(t.a - 0.5), b = Math.max(X(t.b - 0.5), a + 6); return <g key={`${t.key}${t.a}`}><line x1={a} x2={b} y1={Y(0) + 29} y2={Y(0) + 29} stroke="var(--ty-ink-4)" strokeWidth="3" strokeLinecap="round" /><text x={(a + b) / 2} y={Y(0) + 43} textAnchor="middle" className="fv-gunad">{t.key === "bayram" ? "" : t.name.replace(" Bayramı", "")}</text></g> })}
    </svg>}
      {g > 0 && <div className="fv-hits" style={{ left: L, right: 8 }}>{ms.map((x, i) => <button key={x.key} type="button" data-light={`ay-${x.key}`} aria-pressed={i === on} aria-label={`${monLong(i)}: tahmin ${f(x.value)}, hedef ${f(x.target)}, geçen yıl ${f(x.last)}`} data-tip={`${monLong(i)} · ${f(x.value)} · hedef ${f(x.target)}`} onClick={() => onPick(i)} />)}</div>}
    </div>
  )
}
/** O ayın farkı kimden geliyor: aileler, aile seçiliyse ürünleri, ürün seçiliyse bölgeler */
function whoOf(w, sel, unit, i) {
  const gap = (s) => { const x = w.months(size(s), unit)[i]; return x.value - x.target }
  const list = sel.code ? REGIONS.filter((r) => !sel.region || r === sel.region).map((r) => ({ id: r, name: r, gap: gap({ code: sel.code, region: r }) })) : sel.family ? PRODUCTS.filter((p) => p.family === sel.family).map((p) => ({ id: p.code, name: p.name, pic: { code: p.code }, gap: gap({ code: p.code, region: sel.region }) })) : FAMILIES.map((x) => ({ id: x, name: x, pic: { family: x }, gap: gap({ family: x, region: sel.region }) }))
  return list
}
/** O ayın en belirgin nedeni ve işi: bayram kayması, açık kapatma ya da kampanya */
function adviceOf(w, sel, unit, i, f) {
  const x = w.months(sel, unit)[i], k = kurban(w, sel), name = monLong(i), d = x.value - x.target, whole = !sel.family && !sel.region && !sel.code, shut = store.get().locks[x.key]
  if (k.down.key === x.key && k.days < 0 && !w.what.byCalendar) return { title: `Kurban Bayramı ${-k.days} gün öne geldi`, text: `${name} satışı ${f.lira(-k.down.diff)} azalıyor`, label: "Hedefi takvime uydur", run: () => toast("Hedef bu yılın takvimine uydu", { undo: followCalendar() }) }
  const ev = w.stones().filter((s) => s.kind === "kampanya" && weeksOfMonth(x.key).some(([q]) => q === Math.floor(s.week)))[0]
  const fill = whole && d < -x.target * 0.002 && !shut ? fillMonth(w, x.key, unit) : null
  if (fill) return { title: ev ? `${ev.label} kampanyası bu ayda` : `${name} hedefin altında`, text: ev ? `${day(ev.ev.date)} haftasında başlıyor` : `Açık ${f(-d)}`, label: "Açığı kapat", run: () => toast(`${name} hedefe ulaştı`, { undo: editCells(x.key, fill, "Hedef açığı", "Açık kapatma") }) }
  if (ev) return { title: `${ev.label} kampanyası bu ayda`, text: `${day(ev.ev.date)} haftasında başlıyor`, label: "Planda aç", run: () => go("plan", { ay: x.key }) }
  return { title: shut ? `${name} kilitli` : d < 0 ? `${name} hedefin altında` : `${name} hedefini geçiyor`, text: shut ? "Rakamı oynamaz" : `Fark ${plus(f)(d)}`, label: "Planda aç", run: () => go("plan", { ay: x.key }) }
}
const TABS = [{ id: "is", label: "Bakılacaklar" }, { id: "dusen", label: "Yavaşlayan" }, { id: "artan", label: "Büyüyen" }, { id: "hep", label: "Tümü" }]
function Months({ w, sift, sel, unit, m, f }) {
  const months = w.months(sel, unit), t = w.total(sel, unit, m), [at, setAt] = useState(null), on = at == null || at >= m ? worst(months.slice(0, m)) : at, x = months[on], d = x.value - x.target, [tab, setTab] = useState("is"), phone = usePhone()
  const who = useMemo(() => whoOf(w, sel, unit, on).sort((a, b) => (d < 0 ? a.gap - b.gap : b.gap - a.gap)).slice(0, phone ? 5 : 7), [w, unit, on, JSON.stringify(sel)]), peak = Math.max(...who.map((c) => Math.abs(c.gap)), 1e-9), advice = adviceOf(w, sel, unit, on, f) // eslint-disable-line
  const regions = w.regions(unit, m, size({ family: sel.family, code: sel.code })).filter((r) => !sel.region || r.region === sel.region).sort((a, b) => b.value - a.value), rb = Math.max(...regions.map((r) => r.value))
  const jobs = jobsOf(w).filter((j) => sift.has(j.p) && (!sel.region || !j.region || j.region === sel.region)), items = w.products(unit, m, sel.region).filter(sift.has)
  return (
    <div className="s1b">
      <Card className="s1b-ana" light="gelecek" name={<span className="s1b-tac" data-light="rakam"><b>{f(t.mid)}</b><Up v={t.yoy} /><em>hedefe {plus(f)(t.gap)}</em></span>} side={<Key items={[["Tahmin", "kutu", "var(--fv-bar)"], ["Geçen yıl", "kutu", "var(--fv-rest)"], ["Hedef", "centik", "var(--ty-ink)"]]} />}><Columns months={months} m={m} on={on} onPick={setAt} f={f} /></Card>
      <Card className="s1b-yan" light="ay">
        <div className="s1b-ay" aria-live="polite"><span>{monLong(on)} {x.date.getFullYear()}</span><strong>{f(x.value)}</strong><p>hedef {f(x.target)}<Gap v={d} f={f} /></p></div>
        <h4>{d < 0 ? "Açık nereden?" : "Fazla nereden?"}</h4>
        <ul className="s1b-acik">{who.map((c) => <li key={c.id}>{c.pic ? <Pic {...c.pic} s={26} /> : <i />}<span data-tip={c.name}>{c.name}</span><i data-t={c.gap < 0 ? "-" : "+"}><u style={{ width: `${(Math.abs(c.gap) / peak) * 100}%` }} /></i><b>{plus(f)(c.gap)}</b></li>)}</ul>
        <div className="s1b-tyro"><Orb size={34} look={{ x: -0.6, y: -0.4 }} /><span><b>{advice.title}</b><small>{advice.text}</small></span></div>
        <Button kind="light" size="lg" onClick={advice.run}>{advice.label}</Button>
      </Card>
      <Card name="Bölgeler"><ul className="s1b-bol">{regions.map((r) => <li key={r.region}><button type="button" aria-pressed={sel.region === r.region} data-tip={sel.region === r.region ? "Süzgeci kaldır" : `Yalnız ${r.region}`} onClick={() => sift.setSel({ region: sel.region === r.region ? undefined : r.region })}><span>{r.region}</span><i><u style={{ width: `${(r.value / rb) * 100}%` }} /></i><b>{f(r.value)}</b><Up v={r.yoy} /></button></li>)}</ul></Card>
      <Card className="s1b-alt" light="isler" side={<Segmented size="sm" label="Liste" value={tab} onChange={setTab} options={TABS.map((o) => ({ ...o, label: o.id === "is" ? `Bakılacaklar ${jobs.length}` : o.label }))} />}>
        {tab === "is" ? <div className="fv-scroll"><Jobs list={jobs} /></div> : <Table key={tab} dense label="Ürünler" rows={tab === "dusen" ? items.filter((p) => p.pulse < 0) : tab === "artan" ? items.filter((p) => p.pulse > 0) : items} sortBy={tab === "hep" ? ["value", -1] : ["pulse", tab === "dusen" ? 1 : -1]} onPick={(p) => openProduct(p.code, sel.region)} id={(p) => p.code} empty="Bu süzgece uyan ürün yok"
          columns={[{ key: "name", title: "Ürün", width: "54%", render: (p) => <PicName p={p} s={28} /> }, { key: "pulse", title: "Son 3 ay", right: true, width: "21%", render: (p) => <Up v={p.pulse} /> }, { key: "value", title: `${m} ay`, right: true, width: "25%", render: (p) => <b>{f(p.value)}</b> }]} />}
      </Card>
    </div>
  )
}

// ── Hedefe yol: geçen yıldan hedefe basamaklar, yanında bugünün işleri ──
function Steps({ t, rows, f, onPick, year }) {
  const list = [...rows].sort((a, b) => b.value - b.last - (a.value - a.last)), [ref, { w: g, h: y }] = useSize(), from = t.last, stops = list.reduce((a, r) => [...a, a.at(-1) + r.value - r.last], [from])
  const lo0 = Math.min(...stops, t.mid, t.target), hi0 = Math.max(...stops, t.mid, t.target), tight = g < 520, pad = (hi0 - lo0) * 0.12 || hi0 * 0.05, lo = Math.max(0, lo0 - pad * 2), hi = hi0 + pad * 0.3, L = Math.min(168, g * 0.36), K = tight ? 74 : 118, X = (v) => L + ((v - lo) / (hi - lo)) * (g - L - K), h = y / (list.length + 3.6), row = (i) => 24 + i * h, thin = h < 27, s = thin ? 20 : 26
  const torn = (x, yy) => <path d={`M${x} ${yy + h * 0.1}l-5 ${h * 0.27}l9 ${h * 0.26}l-5 ${h * 0.27}`} fill="none" stroke="var(--ty-paper)" strokeWidth="4" />
  const clip = (n) => (n.length * 7.1 > L - 40 ? `${n.slice(0, Math.floor((L - 46) / 7.1))}…` : n), d = t.target - t.mid, grid = marks(hi, tight ? 2 : 5, lo)
  return (
    <div ref={ref} className="fv-cizgi">{g > 0 && y > 0 && <svg width={g} height={y} role="img" aria-label="Geçen yıldan bu yılın tahminine adım adım büyüme">
      {grid.map((v) => <g key={v}><line x1={X(v)} x2={X(v)} y1={18} y2={y - 6} className="fv-izgara" /><text x={X(v)} y={11} textAnchor="middle" className="fv-eks">{f(v, v < 1e9 ? undefined : grid.every((q) => q % 1e8 === 0) ? 1 : 2)}</text></g>)}
      <g><text x={0} y={row(0) + h / 2 + 4} className="s1c-ad" data-k="">Geçen yıl</text><rect x={L} y={row(0) + h * 0.16} width={X(from) - L} height={h * 0.68} rx="5" fill="var(--fv-past)" />{lo > 0 && torn(L + 18, row(0))}<text x={X(from) + 10} y={row(0) + h / 2 + 4} className="s1c-d" data-k="">{f(from)}</text></g>
      {list.map((r, i) => { const v = r.value - r.last, a = X(stops[i]), b = X(stops[i + 1]), yy = row(i + 1), x0 = Math.min(a, b), x1 = Math.max(a, b); return <g key={r.id}>
        <line x1={a} x2={a} y1={yy - h * 0.16} y2={yy + h * 0.16} stroke="var(--ty-ink-4)" /><foreignObject x={0} y={yy + h / 2 - s / 2} width={s} height={s}><Pic {...r.pic} s={s} /></foreignObject><text x={34} y={yy + h / 2 + 4} className="s1c-ad">{clip(r.name)}</text>
        <rect x={x0} y={yy + h * 0.16} width={Math.max(3, x1 - x0)} height={h * 0.68} rx="5" fill={v < 0 ? "var(--fv-neg)" : "var(--fv-bar)"} /><text x={x1 + 10} y={yy + h / 2 + 4} className="s1c-d">{plus(f)(v)}{!tight && <tspan dx="8" className="s1c-y">{r.yoy > 0 ? "+" : ""}{pct(r.yoy, 1)}</tspan>}</text></g> })}
      {(() => { const a = row(list.length + 1), b = row(list.length + 2), x0 = Math.min(X(t.mid), X(t.target)), x1 = Math.max(X(t.mid), X(t.target)); return <g><text x={0} y={a + h / 2 + 4} className="s1c-ad" data-k="">Tahmin {year}</text><rect x={L} y={a + h * 0.16} width={X(t.mid) - L} height={h * 0.68} rx="5" fill="var(--fv-cast)" />{lo > 0 && torn(L + 18, a)}<text x={X(t.mid) - 12} y={a + h / 2 + 5} textAnchor="end" className="s1c-d" data-k="" style={{ fill: "var(--fv-on)" }}>{f(t.mid)}</text>
        <text x={0} y={b + h / 2 + 4} className="s1c-ad" data-k="">Hedef</text><rect x={x0} y={b + h * 0.16} width={Math.max(3, x1 - x0)} height={h * 0.68} rx="5" fill={d > 0 ? "var(--fv-neg-wash)" : "var(--fv-pos-wash)"} stroke={d > 0 ? "var(--fv-neg)" : "var(--fv-pos)"} strokeDasharray="3 3" /><line x1={X(t.target)} x2={X(t.target)} y1={a} y2={b + h} stroke="var(--ty-ink)" strokeWidth="2.400" /><text x={x1 + 10} y={b + h / 2 + 4} className="s1c-d" data-k="">{f(t.target)}</text><text x={x0 - 10} y={b + h / 2 + 4} textAnchor="end" className={d > 0 ? "s1-kotu" : "s1-iyi"}>{d > 0 ? `${f(d)} eksik` : `${f(-d)} fazla`}</text></g> })()}
    </svg>}
      {g > 0 && <div className="s1c-dug" style={{ top: row(1) }}>{list.map((r) => <button key={r.id} type="button" style={{ height: h }} aria-label={`${r.name}: ${plus(f)(r.value - r.last)}`} data-tip={`${r.name} · ${f(r.last)} → ${f(r.value)}`} onClick={() => onPick(r)} />)}</div>}
    </div>
  )
}
function Path({ w, sift, sel, unit, m, f, kind, rows }) {
  const t = w.total(sel, unit, m), months = w.months(sel, unit), jobs = jobsOf(w).filter((j) => sift.has(j.p) && (!sel.region || !j.region || j.region === sel.region)), low = Math.min(...months.slice(0, m).flatMap((x) => [x.value, x.target])) * 0.8, [at, setAt] = useState(null)
  const sum = rows.length ? rows : []
  return (
    <div className="s1c">
      <Card name="Geçen yıldan hedefe" side={<Key items={[["Geçen yıl", "kutu", "var(--fv-past)"], ["Artış", "kutu", "var(--fv-bar)"], ["Düşüş", "kutu", "var(--fv-neg)"]]} />} light="gelecek">{sum.length ? <div className="s1c-yol"><Steps t={t} rows={sum} f={f} year={MONTHS[0].date.getFullYear()} onPick={(r) => (kind === "aile" ? sift.setSel({ family: r.family, code: undefined }) : openProduct(r.code, sel.region))} /></div> : <None onClear={sift.clear} />}</Card>
      <Card className="s1c-is" light="isler" name={<span className="s1c-bas"><Orb size={26} />Bugün bakılacaklar</span>} side={<span className="ty-s ty-3">{jobs.length} iş</span>}>
        <Jobs list={jobs.slice(0, 5)} />
        <div className="s1c-yil"><header><b>Yıl içinde</b><Key items={[KEY.cast, KEY.goal]} /></header><Line months={months} m={m} past={false} days={false} floor={low} f={f} at={at} onAt={setAt} card={(i) => <><h4>{monLong(i)}</h4><Rows items={[["Tahmin", f(months[i].value), "t"], ["Hedef", f(months[i].target), "h"]]} /></>} /></div>
      </Card>
    </div>
  )
}
