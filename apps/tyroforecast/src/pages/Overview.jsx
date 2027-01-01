// Genel bakış: aynı tahmin üç görünümde, üçü de aşağı akar. Pano (rakamlar, çizgi, aileler), Ay ay (aya bas, nedenini gör), Yol (geçen yıldan hedefe).
import { useMemo, useState } from "react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import DashboardSquare01Icon from "@hugeicons/core-free-icons/DashboardSquare01Icon"
import Stairs01Icon from "@hugeicons/core-free-icons/Stairs01Icon"
import { Button, Segmented, day, go, pct, slug, toast, useRoute, useSize } from "@tyro/ui"
import { Kpi, More } from "@tyro/ui/work.jsx"
import { Pic, PicName } from "../look/Pic.jsx"
import { Jobs, jobsOf } from "../look/jobs.jsx"
import { Bar, Card, DAYS, Export, Goal, Hint, KEY, Key, Line, None, Page, Rows, Section, State, Table, Tens, Trend, Up, axis, familyState, hop, marks, monAt, monLong, plus, rangeOf, scopeOf, spanText, stateOf, trendOf, useLook, useSift, useUnit } from "../look/parts.jsx"
import { FAMILIES, MONTHS, PRODUCTS, REGIONS, editCells, fillMonth, followCalendar, kurban, openProduct, store, usePlan, weeksOfMonth } from "../state/index.js"
import { useHints } from "../state/insights.jsx"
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
  const w = usePlan(), sift = useSift(), { unit, m, f } = useUnit(), [look, setLook] = useLook("ufuk", LOOKS), { kind, rows } = useRows(w, sift, unit, m), View = { pano: Board, aylar: Months, yol: Path }[look], hints = useHints(look === "yol" ? "yol" : "ufuk")
  const columns = [{ title: kind === "aile" ? "Aile" : "Ürün", key: "name", width: 34 }, { title: "Beklenen", key: "value", format: "#,##0" }, { title: "Hedef", key: "target", format: "#,##0" }, { title: "Geçen yıl", key: "last", format: "#,##0" }, { title: "Yıllık", key: "yoy", format: "0.0%" }]
  // Aileye basınca süzgeç olur, ürüne basınca mercek açılır
  const open = (r) => (r.code ? openProduct(r.code, sift.sel.region) : sift.setSel({ family: r.family, code: undefined }))
  return (
    <Page flow name="Genel bakış" sub={spanText(m)} looks={LOOKS} look={look} onLook={setLook} acts={<><Export file="Genel bakış" columns={columns} rows={rows} /><Button kind="ink" onClick={() => go("plan")}>Planı aç</Button></>} bar={<Bar sift={sift} />} hint={look !== "aylar" && <Hint of={hints} />}>
      <View {...{ w, sift, sel: sift.sel, unit, m, f, kind, rows, open }} />
    </Page>
  )
}
const size = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v))
/** Hedefe göre en geride kalan ay */
const worst = (ms) => ms.reduce((b, x, i) => ((x.value - x.target) / x.target < (ms[b].value - ms[b].target) / ms[b].target ? i : b), 0)

// ── Pano: dört rakam, bir çizgi, altında bütün aileler. Her rakam kendi sayfasını açar ──
function Board({ w, sift, sel, unit, m, f, kind, rows, open }) {
  const t = w.total(sel, unit, m), o = w.measures(sel, m), months = w.months(sel, unit), band = useMemo(() => rangeOf(w, sel, unit), [w, unit, JSON.stringify(sel)]), [at, setAt] = useState(null), ten = Math.round(t.odds * 10), scope = scopeOf(sel), low = worst(months.slice(0, m)), lack = months[low].target - months[low].value // eslint-disable-line
  const columns = [
    { key: "name", title: kind === "aile" ? "Aile" : "Ürün", width: "28%", tel: "46%", render: (r) => (kind === "aile" ? <PicName p={r} s={34} sub={null} /> : <PicName p={r} s={34} />) },
    { key: "trend", title: "Geçen yıl ve tahmin", width: "21%", sort: false, render: (r) => <Trend {...trendOf(w, size({ ...sel, ...r.pic }), unit)} g={176} y={32} /> },
    { key: "value", title: "Beklenen", right: true, width: "13%", tel: "26%", render: (r) => <b>{f(r.value)}</b> },
    { key: "yoy", title: "Geçen yıla göre", right: true, width: "13%", render: (r) => <Up v={r.yoy} /> },
    { key: "gap", title: "Hedefe göre", right: true, width: "12%", tel: "28%", render: (r) => plus(f)(r.gap) },
    { key: "state", title: "Durum", width: "13%", get: (r) => (kind === "aile" ? familyState : stateOf)(r)[1], render: (r) => { const [tone, word] = (kind === "aile" ? familyState : stateOf)(r); return <State t={tone}>{word}</State> } },
  ]
  return (
    <>
      <div className="s1a">
        <div className="fw-kpis" data-light="rakam">
          <Kpi name="Beklenen satış" v={f(t.mid)} up={<Up v={t.yoy} />} note="geçen yıla göre" tip="Nedenlerini gör" onClick={() => go("nedenler", scope)} />
          <Kpi name="Hedefe göre" v={plus(f)(t.gap)} up={<Goal v={t.mid} h={t.target} full={1.06} />} note={pct(t.mid / t.target)} tip="Hedefe yolu gör" onClick={() => hop("ufuk", "pano", "yol")} />
          <Kpi name="Beklenen kâr" v={f.lira(o.kar)} note={`marj ${pct(o.marj, 1)}`} tip="Ürünleri gör" onClick={() => go("urunler", { ...scope, gorunum: "liste" })} />
          <Kpi name="Hedefi tutturma ihtimali" v={pct(t.odds)} up={<Tens v={t.odds} />} note={`${ten} / 10`} tip="Senaryoları karşılaştır" onClick={() => go("senaryolar")} />
        </div>
        <Card className="s1a-ana" name="Aylık satış" side={<Key items={[KEY.past, KEY.cast, KEY.band, KEY.goal]} />} light="gelecek">
          <Line months={months} m={m} band={band} at={at} onAt={(i, hit) => (hit ? hop("ufuk", "pano", "aylar", { ay: months[i].key }) : setAt(i))} f={f} flag={lack > months[low].target * 0.01 && at == null ? { at: low, text: `${monLong(low)} hedefin ${f(lack)} altında` } : undefined}
            card={(i) => { const x = months[i], d = x.value - x.target; return <><h4>{monLong(i)} {x.date.getFullYear()}</h4><Rows items={[["Tahmin", f(x.value), "t"], ["Hedef", f(x.target), "h"], ["Geçen yıl", f(x.last), "g"]]} /><p className="s1a-alt" data-t={d < 0 ? "-" : "+"}>Hedefin {f(Math.abs(d))} {d < 0 ? "altında" : "üstünde"}</p></> }} />
        </Card>
      </div>
      <Section name={kind === "aile" ? "Ürün aileleri" : sel.family ?? "Ürünler"} note={`${rows.length} ${kind === "aile" ? "aile" : "ürün"}`} light="raf">
        <Card>{rows.length ? <Table label="Aileler ve ürünler" rows={rows} columns={columns} sortBy={["value", -1]} onPick={open} /> : <None onClear={sift.clear} />}</Card>
      </Section>
    </>
  )
}

// ── Ay ay: aya bas, yanındaki panel o ayı anlatsın ──
function Columns({ months, m, on, onPick, f }) {
  const [ref, { w: g, h: y }] = useSize(), ms = months.slice(0, m), L = 68, B = 46, T = 26, top = Math.max(...ms.map((x) => Math.max(x.target, x.value, x.last))) * 1.06, step = (g - L - 8) / m, X = (i) => L + (i + 0.5) * step, Y = (v) => T + (1 - v / top) * (y - T - B), wide = Math.min(36, step * 0.46), read = axis(f)
  // Açığı yazılan aylar: seçili olan ve en geride kalan; yan yanaysalar yalnız seçili
  const bad = (i) => ms[i].value < ms[i].target * 0.985, far = worst(ms), told = [on, ...(Math.abs(far - on) * step > 76 ? [far] : [])].filter(bad)
  return (
    <div ref={ref} className="fv-cizgi">{g > 0 && y > 0 && <svg width={g} height={y} role="img" aria-label="Aylara göre tahmin, hedef ve geçen yıl">
      <rect x={X(on) - step / 2 + 2} width={step - 4} y={6} height={y - 12} rx="12" fill="var(--fv-wash)" />
      {marks(top, 4).map((v) => <g key={v}><line x1={L} x2={g - 8} y1={Y(v)} y2={Y(v)} className="fv-izgara" /><text x={L - 10} y={Y(v) + 4} textAnchor="end" className="fv-eks">{read(v)}</text></g>)}
      {ms.map((x, i) => { const c = X(i); return <g key={x.key}>
        <rect x={c - wide / 2 - 7} y={Y(x.last)} width={wide} height={Math.max(0, Y(0) - Y(x.last))} rx="5" fill="var(--fv-rest)" />
        <rect x={c - wide / 2 + 3} y={Y(x.value)} width={wide} height={Math.max(0, Y(0) - Y(x.value))} rx="5" fill={i === on ? "var(--fv-cast)" : "var(--fv-bar)"} />
        <line x1={c - wide / 2 - 3} x2={c + wide / 2 + 8} y1={Y(x.target)} y2={Y(x.target)} stroke="var(--ty-ink)" strokeWidth="2.400" strokeLinecap="round" />
        {told.includes(i) && <text x={c + 2} y={step < 64 ? 20 : Y(Math.max(x.target, x.value)) - 11} textAnchor="middle" className="s1b-kotu">{f(x.value - x.target, 0)}</text>}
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
  if (sel.code) return REGIONS.filter((r) => !sel.region || r === sel.region).map((r) => ({ id: r, name: r, code: sel.code, region: r, gap: gap({ code: sel.code, region: r }) }))
  if (sel.family) return PRODUCTS.filter((p) => p.family === sel.family).map((p) => ({ id: p.code, name: p.name, code: p.code, pic: { code: p.code }, gap: gap({ code: p.code, region: sel.region }) }))
  return FAMILIES.map((x) => ({ id: x, name: x, family: x, pic: { family: x }, gap: gap({ family: x, region: sel.region }) }))
}
/** O ayın en belirgin nedeni ve işi: bayram kayması, açık kapatma ya da kampanya. <Hint> biçiminde */
function adviceOf(w, sel, unit, i, f) {
  const x = w.months(sel, unit)[i], k = kurban(w, sel), name = monLong(i), d = x.value - x.target, whole = !sel.family && !sel.region && !sel.code, shut = store.get().locks[x.key], say = (text, label, run) => ({ id: `ay-${x.key}-${label}`, at: `ay-${x.key}`, text, action: { label, run } }), plan = () => go("plan", { ay: x.key })
  if (k.down.key === x.key && k.days < 0 && !w.what.byCalendar) return say(`Kurban ${-k.days} gün öne geldi; ${name} satışı ${f.lira(-k.down.diff)} azalıyor.`, "Hedefi uydur", () => toast("Hedef bu yılın takvimine uydu", { undo: followCalendar() }))
  const ev = w.stones().filter((s) => s.kind === "kampanya" && weeksOfMonth(x.key).some(([q]) => q === Math.floor(s.week)))[0], fill = whole && d < -x.target * 0.002 && !shut ? fillMonth(w, x.key, unit) : null
  if (fill) return say(`${name} açığı, geride kalan ${Object.keys(fill).length} aileye dağıtılırsa kapanır.`, "Açığı kapat", () => toast(`${name} hedefe ulaştı`, { undo: editCells(x.key, fill, "Hedef açığı", "Açık kapatma") }))
  if (ev) return say(`${ev.label} kampanyası ${day(ev.ev.date)} haftasında başlıyor.`, "Planda aç", plan)
  return say(shut ? `${name} kilitli, rakamı oynamaz.` : `${name} hedefin ${f(Math.abs(d))} ${d < 0 ? "altında" : "üstünde"}.`, "Planda aç", plan)
}
const TABS = [{ id: "is", label: "Bugün" }, { id: "dusen", label: "Yavaşlayan" }, { id: "artan", label: "Büyüyen" }]
function Months({ w, sift, sel, unit, m, f, open }) {
  const { query } = useRoute("ufuk"), months = w.months(sel, unit), asked = months.findIndex((x) => x.key === query.ay), on = asked < 0 || asked >= m ? worst(months.slice(0, m)) : asked, x = months[on], d = x.value - x.target, [tab, setTab] = useState("is")
  const who = useMemo(() => whoOf(w, sel, unit, on).sort((a, b) => (d < 0 ? a.gap - b.gap : b.gap - a.gap)).slice(0, 5), [w, unit, on, JSON.stringify(sel)]), peak = Math.max(...who.map((c) => Math.abs(c.gap)), 1e-9), advice = adviceOf(w, sel, unit, on, f) // eslint-disable-line
  const regions = w.regions(unit, m, size({ family: sel.family, code: sel.code })).filter((r) => !sel.region || r.region === sel.region).sort((a, b) => b.value - a.value), rb = Math.max(...regions.map((r) => r.value))
  const jobs = jobsOf(w).filter((j) => sift.has(j.p) && (!sel.region || !j.region || j.region === sel.region)), items = w.products(unit, m, sel.region).filter(sift.has), list = items.filter((p) => (tab === "dusen" ? p.pulse < 0 : p.pulse > 0)).sort((a, b) => (tab === "dusen" ? 1 : -1) * (a.pulse - b.pulse))
  return (
    <>
      <div className="s1b">
        <Card light="gelecek" name="Tahmin, hedef ve geçen yıl" side={<Key items={[["Tahmin", "kutu", "var(--fv-bar)"], ["Geçen yıl", "kutu", "var(--fv-rest)"], ["Hedef", "centik", "var(--ty-ink)"]]} />}><Columns months={months} m={m} on={on} onPick={(i) => go("ufuk", { ...query, ay: months[i].key }, { replace: true })} f={f} /></Card>
        <Card className="s1b-yan" light="ay">
          <div className="s1b-ay" aria-live="polite"><span>{monLong(on)} {x.date.getFullYear()}</span><strong>{f(x.value)}</strong><p>hedef {f(x.target)}<State t={d < 0 ? "kotu" : "iyi"}>{plus(f)(d)}</State></p></div>
          <h4>{d < 0 ? "Açık nereden?" : "Fazla nereden?"}</h4>
          <ul className="s1b-acik">{who.map((c) => <li key={c.id}><button type="button" data-tip={c.pic?.family ? "Ürünlerini gör" : "Ürünü aç"} onClick={() => (c.region ? openProduct(c.code, c.region) : open(c))}>{c.pic ? <Pic {...c.pic} s={28} /> : <i />}<span>{c.name}</span><i data-t={c.gap < 0 ? "-" : "+"}><u style={{ width: `${(Math.abs(c.gap) / peak) * 100}%` }} /></i><b>{plus(f)(c.gap)}</b></button></li>)}</ul>
        </Card>
        <Hint of={advice} />
      </div>
      <div className="fv-altin s1b-alt">
        <Section name="Bakılacaklar" light="isler" side={<Segmented size="sm" label="Liste" value={tab} onChange={setTab} options={TABS} />}>
          <Card>{tab === "is" ? <Jobs list={jobs} /> : <>
            <Table key={tab} label="Ürünler" rows={list.slice(0, 5)} onPick={open} id={(p) => p.code} empty="Bu süzgece uyan ürün yok"
              columns={[{ key: "name", title: "Ürün", sort: false, width: "54%", tel: "48%", render: (p) => <PicName p={p} /> }, { key: "pulse", title: "Son 3 ay", sort: false, right: true, width: "21%", tel: "24%", render: (p) => <Up v={p.pulse} /> }, { key: "value", title: `${m} ay`, sort: false, right: true, width: "25%", tel: "28%", render: (p) => <b>{f(p.value)}</b> }]} />
            {list.length > 5 && <div className="fv-foot"><span>{list.length} ürün</span><More icon={ArrowRight01Icon} onClick={() => go("urunler", { ...scopeOf(sel), gorunum: "liste" })}>Hepsi</More></div>}</>}</Card>
        </Section>
        <Section name="Bölgeler">
          <Card><ul className="fv-sira s1b-bol">{regions.map((r) => <li key={r.region}><button type="button" data-tip="Bölgenin ürünlerini gör" onClick={() => go("urunler", { ...scopeOf(sel), bolge: slug(r.region), gorunum: "liste" })}><span>{r.region}</span><i><u style={{ width: `${(r.value / rb) * 100}%` }} /></i><b>{f(r.value)}</b><Up v={r.yoy} /></button></li>)}</ul></Card>
        </Section>
      </div>
    </>
  )
}

// ── Hedefe yol: geçen yıldan hedefe basamaklar, altında bugünün işleri ──
/** Rakamlar çubuğun ucunda değil sağdaki iki sütunda: tutar ve yüzde alt alta hizalı okunur */
function Steps({ t, rows, f, onPick, year }) {
  const list = [...rows].sort((a, b) => b.value - b.last - (a.value - a.last)), [ref, { w: g, h: y }] = useSize(), from = t.last, stops = list.reduce((a, r) => [...a, a.at(-1) + r.value - r.last], [from])
  const lo0 = Math.min(...stops, t.mid, t.target), hi0 = Math.max(...stops, t.mid, t.target), tight = g < 560, pad = (hi0 - lo0) * 0.12 || hi0 * 0.05, lo = Math.max(0, lo0 - pad * 2), hi = hi0 + pad * 0.3, L = Math.min(216, g * (tight ? 0.43 : 0.38)), K = tight ? 84 : 224, X = (v) => L + ((v - lo) / (hi - lo)) * (g - L - K), T = 28, h = (y - T - 4) / (list.length + 3), row = (i) => T + i * h, s = Math.min(tight ? 22 : 30, h - 8), C1 = tight ? g : g - 84, C2 = g - 4
  const torn = (x, yy) => <path d={`M${x} ${yy + h * 0.14}l-5 ${h * 0.24}l9 ${h * 0.24}l-5 ${h * 0.24}`} fill="none" stroke="var(--ty-paper)" strokeWidth="4" />
  const clip = (n) => (n.length * 7.2 > L - s - 14 ? `${n.slice(0, Math.floor((L - s - 20) / 7.2))}…` : n), d = t.target - t.mid, grid = marks(hi, tight ? 2 : 5, lo), mid = (i) => row(i) + h / 2 + 5, a = list.length + 1, x0 = Math.min(X(t.mid), X(t.target)), x1 = Math.max(X(t.mid), X(t.target)), note = d > 0 ? `${f(d)} eksik` : `${f(-d)} fazla`, room = x0 - L > 130
  return (
    <div ref={ref} className="fv-cizgi">{g > 0 && y > 0 && <svg width={g} height={y} role="img" aria-label="Geçen yıldan bu yılın tahminine adım adım büyüme">
      {grid.map((v) => <g key={v}><line x1={X(v)} x2={X(v)} y1={T} y2={y} className="fv-izgara" /><text x={X(v)} y={12} textAnchor="middle" className="fv-eks">{f(v, v < 1e9 ? undefined : grid.every((q) => q % 1e8 === 0) ? 1 : 2)}</text></g>)}
      {!tight && <><text x={C1} y={12} textAnchor="end" className="fv-eks">Artış</text><text x={C2} y={12} textAnchor="end" className="fv-eks">Yıllık</text></>}
      {[1, a].map((i) => <line key={i} x1={0} x2={g} y1={row(i)} y2={row(i)} className="fv-izgara" />)}
      <text x={0} y={mid(0)} className="s1c-ad" data-k="">Geçen yıl</text><rect x={L} y={row(0) + h * 0.2} width={X(from) - L} height={h * 0.6} rx="5" fill="var(--fv-past)" />{lo > 0 && torn(L + 18, row(0))}<text x={C1} y={mid(0)} textAnchor="end" className="s1c-d" data-k="">{f(from)}</text>
      {list.map((r, i) => { const v = r.value - r.last, p = X(stops[i]), q = X(stops[i + 1]); return <g key={r.id}>
        <line x1={p} x2={p} y1={row(i + 1) - h * 0.2} y2={row(i + 1) + h * 0.2} stroke="var(--ty-ink-4)" /><foreignObject x={0} y={row(i + 1) + h / 2 - s / 2} width={s} height={s}><Pic {...r.pic} s={s} /></foreignObject><text x={s + 10} y={mid(i + 1)} className="s1c-ad">{clip(r.name)}</text>
        <rect x={Math.min(p, q)} y={row(i + 1) + h * 0.2} width={Math.max(3, Math.abs(q - p))} height={h * 0.6} rx="5" fill={v < 0 ? "var(--fv-neg)" : "var(--fv-bar)"} /><text x={C1} y={mid(i + 1)} textAnchor="end" className="s1c-d">{plus(f)(v)}</text>{!tight && <text x={C2} y={mid(i + 1)} textAnchor="end" className="s1c-y">{r.yoy > 0 ? "+" : ""}{pct(r.yoy, 1)}</text>}</g> })}
      <text x={0} y={mid(a)} className="s1c-ad" data-k="">Tahmin {year}</text><rect x={L} y={row(a) + h * 0.2} width={X(t.mid) - L} height={h * 0.6} rx="5" fill="var(--fv-cast)" />{lo > 0 && torn(L + 18, row(a))}<text x={C1} y={mid(a)} textAnchor="end" className="s1c-d" data-k="">{f(t.mid)}</text>{!tight && <text x={C2} y={mid(a)} textAnchor="end" className="s1c-y">{t.yoy > 0 ? "+" : ""}{pct(t.yoy, 1)}</text>}
      <text x={0} y={mid(a + 1)} className="s1c-ad" data-k="">Hedef</text><rect x={x0} y={row(a + 1) + h * 0.2} width={Math.max(3, x1 - x0)} height={h * 0.6} rx="5" fill={d > 0 ? "var(--fv-neg-wash)" : "var(--fv-pos-wash)"} stroke={d > 0 ? "var(--fv-neg)" : "var(--fv-pos)"} strokeDasharray="3 3" /><line x1={X(t.target)} x2={X(t.target)} y1={row(a)} y2={y} stroke="var(--ty-ink)" strokeWidth="2.400" /><text x={tight ? 46 : room ? x0 - 12 : x1 + 12} y={mid(a + 1)} textAnchor={room && !tight ? "end" : "start"} className="s1c-fark" data-t={d > 0 ? "-" : "+"}>{tight ? plus(f)(-d) : note}</text><text x={C1} y={mid(a + 1)} textAnchor="end" className="s1c-d" data-k="">{f(t.target)}</text>
    </svg>}
      {g > 0 && <div className="s1c-dug" style={{ top: row(1) }}>{list.map((r) => <button key={r.id} type="button" style={{ height: h }} aria-label={`${r.name}: ${plus(f)(r.value - r.last)}`} data-tip={`${f(r.last)} → ${f(r.value)}`} onClick={() => onPick(r)} />)}</div>}
    </div>
  )
}
function Path({ w, sift, sel, unit, m, f, rows, open }) {
  const t = w.total(sel, unit, m), jobs = jobsOf(w).filter((j) => sift.has(j.p) && (!sel.region || !j.region || j.region === sel.region))
  return (
    <>
      <Card name="Geçen yıldan hedefe" side={<Key items={[["Geçen yıl", "kutu", "var(--fv-past)"], ["Artış", "kutu", "var(--fv-bar)"], ["Düşüş", "kutu", "var(--fv-neg)"]]} />} light="gelecek">{rows.length ? <div className="s1c-yol" style={{ height: `${(rows.length + 3) * 2.5 + 3}rem` }}><Steps t={t} rows={rows} f={f} year={MONTHS[0].date.getFullYear()} onPick={open} /></div> : <None onClear={sift.clear} />}</Card>
      <Section name="Bugün bakılacaklar" note="Açığı kapatacak işler" light="isler"><Card><Jobs list={jobs.slice(0, 5)} /></Card></Section>
    </>
  )
}
