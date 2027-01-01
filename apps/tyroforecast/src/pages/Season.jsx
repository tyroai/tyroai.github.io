// Mevsim: hangi ürün ne zaman satılır? Isı tablosu, Yıl saati ve hazırlık takvimi. Üçü de aşağı akar.
import { useMemo, useState } from "react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import CalendarRangeIcon from "@hugeicons/core-free-icons/CalendarRangeIcon"
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon"
import PackageIcon from "@hugeicons/core-free-icons/PackageIcon"
import Table01Icon from "@hugeicons/core-free-icons/Table01Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { Button, Icon, Orb, Select, addDays, day, num, slug, today, toast, useRoute, useSize } from "@tyro/ui"
import { AddEvent, EventPop, eventIcon } from "../look/Event.jsx"
import { Pic } from "../look/Pic.jsx"
import { Bar, Card, DAYS, Export, Hint, Key, None, Page, Section, hop, monAt, monLong, monthPos, useLook, useSift, useUnit } from "../look/parts.jsx"
import { FAMILIES, MONTHS, PRODUCTS, openProduct, touches, useDated, view } from "../state/index.js"
import { useHints } from "../state/insights.jsx"
import { QTY, SET } from "../sets/index.js"
import "./Season.css"

const LOOKS = [{ id: "isi", label: "Isı tablosu", icon: Table01Icon }, { id: "saat", label: "Yıl saati", icon: Clock01Icon }, { id: "takvim", label: "Takvim", icon: CalendarRangeIcon }]
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length
/** Bir satırın on iki ayı: değer, geçen yıl, ortalamaya oran, zirve ve dip ayı */
const lineOf = (w, sel, unit) => w.once(`mevsim${unit}${JSON.stringify(sel)}`, () => { const ms = w.months(sel, unit), v = ms.map((x) => x.value), o = mean(v) || 1; return { v, last: ms.map((x) => x.last), idx: v.map((x) => x / o), peak: v.indexOf(Math.max(...v)), dip: v.indexOf(Math.min(...v)) } })
/** Isı rengi: düşük ay açık, yüksek ay koyu turuncu (temadan gelir) */
const heat = (x) => { const t = Math.max(0, Math.min(1, (x - 0.5) / 0.92)), i = Math.min(2, Math.floor(t * 3)), k = Math.round((t * 3 - i) * 100); return `color-mix(in oklab, var(--s3-${i + 1}) ${k}%, var(--s3-${i}))` }
/** Hücredeki yazı: açıkta mürekkep, ortada ve koyuda temanın okunan rengi */
const over = (x) => { const t = (x - 0.5) / 0.92; return `var(--s3-${t > 0.95 ? "on" : t > 0.7 ? "mid" : "ink"})` }
/** Stok, sezonun başından beş hafta önce hazır olmalı */
const LEAD = 35, readyBy = (i) => addDays(MONTHS[i].date, -LEAD), due = (d) => (d < today() ? "hemen" : day(d))
/** Ay hücresinin biçimi: bütün sütun aynı ölçekte okunur */
function scaleOf(unit, top) { const k = unit === "lira" ? 1 : QTY.k, t = top * k, by = t >= 5e6 ? 1e6 : t >= 5e3 ? 1e3 : 1, word = unit === "lira" ? "₺" : QTY.name; return { text: (v) => num((v * k) / by, (v * k) / by < 10 && by > 1 ? 1 : 0), name: `${by === 1e6 ? "Mn " : by === 1e3 ? "bin " : ""}${word}` } }
/** Yüksek sezonlar: ortalamanın üstüne çıkılan ve inilen an [[a, b]] (ay, kesirli) */
const HIGH = 1.06
const seasonsOf = (idx) => { const on = []; idx.forEach((v, i) => { if (v < HIGH) return; const s = on.at(-1); if (s && s.b === i - 1) s.b = i; else on.push({ a: i, b: i }) }); return on.map(({ a, b }) => { const p = idx[a - 1], n = idx[b + 1]; return [p === undefined ? 0 : a - 0.5 + (HIGH - p) / (idx[a] - p), n === undefined ? 12 : b + 0.5 + (idx[b] - HIGH) / (idx[b] - n)] }).map(([a, b]) => [a, Math.max(b, a + 0.7)]) }
const dateAt = (x) => addDays(MONTHS[Math.min(11, Math.floor(x))].date, Math.round((x % 1) * 30))
/** Hazırlık işareti: veri setine göre saklanır */
const useReady = () => { const kept = view.use().ready ?? {}; return [(id) => !!kept[`${SET.id}/${id}`], (id, on) => view.set((v) => ({ ...v, ready: { ...v.ready, [`${SET.id}/${id}`]: on || undefined } }))] }
const markReady = (set, id, on) => { set(id, on); toast(on ? `${id} stoğu hazır` : `${id} yeniden listede`, { undo: () => set(id, !on) }) }

export default function Season() {
  const w = useDated(), sift = useSift(), { sel } = sift, { unit, f } = useUnit(), [look, setLook] = useLook("mevsim", LOOKS), { query, go } = useRoute("ufuk"), peak = query.zirve != null ? Number(query.zirve) : null, hints = useHints("mevsim")
  const rows = useMemo(() => FAMILIES.map((x) => ({ id: x, family: x, ...lineOf(w, { family: x, region: sel.region }, unit) })).filter((r) => (!sel.family || r.family === sel.family) && (peak == null || r.peak === peak) && PRODUCTS.some((p) => p.family === r.family && sift.has(p))), [w, unit, peak, sift.q, JSON.stringify(sel)]) // eslint-disable-line
  const put = (patch) => go("mevsim", { ...query, ...patch }, { replace: true }), clear = () => go("mevsim", { gorunum: query.gorunum }, { replace: true }), View = { isi: Heat, saat: Clock, takvim: Strip }[look]
  const items = rows.flatMap((r) => [{ name: r.family, ...r }, ...PRODUCTS.filter((p) => p.family === r.family && sift.has(p)).map((p) => ({ name: p.name, ...lineOf(w, { code: p.code, region: sel.region }, unit) }))]), columns = [{ title: "Ürün", key: "name", width: 36 }, ...MONTHS.map((x, i) => ({ title: monAt(i), get: (r) => r.v[i], format: "#,##0" })), { title: "Zirve", get: (r) => monLong(r.peak), width: 12 }]
  return (
    <Page flow name="Mevsim" sub={MONTHS[0].date.getFullYear()} looks={LOOKS} look={look} onLook={setLook} acts={<><Export file="Mevsim" columns={columns} rows={items} /><AddEvent w={w} sel={sel} /></>} hint={<Hint of={hints} />}
      bar={<Bar sift={{ ...sift, clear, dirty: sift.dirty || peak != null }} months={false} unit={look !== "takvim"} extra={look !== "saat" && <Select label="Zirve ayı" all="Bütün zirve ayları" options={MONTHS.map((_, i) => ({ id: String(i), label: monLong(i) }))} value={peak == null ? null : String(peak)} onChange={(v) => put({ zirve: v ?? undefined })} />} />}>
      {rows.length ? <View {...{ w, sift, sel, unit, f, rows, put, query }} /> : <Card><None onClear={clear} /></Card>}
    </Page>
  )
}

// ── Isı tablosu: satır aile, sütun ay. Rakam zirvede ve dipte yazar, kalanı üstüne gelince; aileye basınca ürünleri açılır ──
function Heat({ w, sift, sel, unit, f, rows }) {
  const [shut, setShut] = useState(null), auto = !!(sel.family || sift.q || sel.code), isOpen = (x) => shut?.[x] ?? auto, total = lineOf(w, { ...sel, ...(sel.code && { family: undefined }) }, unit), top = Math.max(...total.v), cell = scaleOf(unit, Math.max(...rows.flatMap((r) => r.v))), sum = scaleOf(unit, top)
  const list = rows.flatMap((r) => [r, ...(isOpen(r.family) ? PRODUCTS.filter((p) => p.family === r.family && sift.has(p)).map((p) => ({ id: p.code, p, ...lineOf(w, { code: p.code, region: sel.region }, unit) })) : [])]), visit = (r, i) => (r.p ? openProduct(r.p.code, sel.region) : hop("mevsim", "isi", "saat", { aile: slug(r.family), ay: i }))
  return (
    <Card className="s3a" light="one-cikan" name="Hangi ay çok satar?" side={<span className="s3-ol"><span>düşük</span><i /><span>yüksek</span></span>}><div className="s3a-kay"><table>
      <colgroup><col style={{ width: "14rem" }} />{MONTHS.map((x) => <col key={x.key} />)}<col style={{ width: "8rem" }} /></colgroup>
      <thead>
        <tr className="s3a-sil"><th scope="row">Toplam<small>{sum.name}</small></th>{total.v.map((v, i) => <th key={i} data-tip={`${monLong(i)} · ${f(v)}`}><span><b>{sum.text(v)}</b><i style={{ height: `${(v / top) * 3.75}rem`, background: heat(total.idx[i]) }} /></span></th>)}<th /></tr>
        <tr className="s3a-ay"><th>{cell.name !== sum.name && <small>{cell.name}</small>}</th>{MONTHS.map((x, i) => <th key={x.key} scope="col">{monAt(i)}</th>)}<th scope="col">Stok son gün</th></tr>
      </thead>
      <tbody>{list.map((r) => <tr key={r.id} data-alt={r.p ? "" : undefined}>
        <th scope="row">{r.p ? <button type="button" className="s3a-ad" onClick={() => openProduct(r.p.code, sel.region)}><Pic code={r.p.code} s={28} /><span>{r.p.name}</span></button> : <button type="button" className="s3a-ad" aria-expanded={isOpen(r.family)} data-tip={isOpen(r.family) ? "Ürünleri kapat" : "Ürünleri aç"} onClick={() => setShut((x) => ({ ...x, [r.family]: !isOpen(r.family) }))}><Icon of={ArrowRight01Icon} size={14} /><Pic family={r.family} s={34} /><span>{r.family}</span></button>}</th>
        {r.v.map((v, i) => <td key={i} className="s3a-h" data-z={i === r.peak || undefined} data-oku={i === r.peak || i === r.dip || undefined} data-tip={`${monLong(i)} · ${f(v)} · ortalamanın ${num(r.idx[i], 1)} katı`} onClick={() => visit(r, i)}><span style={{ background: heat(r.idx[i]), color: over(r.idx[i]) }}><b>{cell.text(v)}</b></span></td>)}
        <td>{!r.p && <button type="button" className="s3a-gun" data-tip={`${monLong(r.peak)} zirvesi için`} onClick={() => visit(r, r.peak)}><Icon of={PackageIcon} size={15} />{due(readyBy(r.peak))}</button>}</td></tr>)}</tbody>
      <tfoot><tr><td />{MONTHS.map((x, i) => { const g = DAYS.find((d) => d.key !== "bayram" && Math.floor(Math.max(0, d.a)) === i); return <td key={x.key}>{g && <span className="s3a-tat" style={{ left: `${(Math.max(0, g.a) - i) * 100}%`, width: `${Math.max(28, (g.b - g.a) * 100)}%` }}>{g.name.replace(" Bayramı", "")}</span>}</td> })}<td /></tr></tfoot>
    </table></div></Card>
  )
}

// ── Yıl saati: bir aile, on iki ay, tek bakış ──
const spot = (r, a) => [Math.cos(a) * r, Math.sin(a) * r]
const slice = (r0, r1, a0, a1) => { const p = [spot(r0, a0), spot(r1, a0), spot(r1, a1), spot(r0, a1)].map((q) => q.map((v) => v.toFixed(1)).join(" ")); return `M${p[0]}L${p[1]}A${r1} ${r1} 0 0 1 ${p[2]}L${p[3]}A${r0} ${r0} 0 0 0 ${p[0]}Z` }
const arc = (q, a, b) => { const [x0, y0] = spot(q, a), [x1, y1] = spot(q, b); return `M${x0} ${y0}A${q} ${q} 0 0 1 ${x1} ${y1}` }
function Dial({ r, at, pick, unit, f }) {
  const [ref, { w: g, h: y }] = useSize(), R = Math.min(g, y) / 2 - 38, r0 = R * 0.34, top = Math.max(...r.v, ...r.last), U = (v) => r0 + 8 + (v / top) * (R - r0 - 8), A = (i) => (i / 12) * Math.PI * 2 - Math.PI / 2, S = (Math.PI * 2) / 12, b = 0.032, cell = scaleOf(unit, top), now = at % 12
  return (
    <div ref={ref} className="fv-cizgi">{g > 0 && R > 40 && <svg width={g} height={y} role="group" aria-label="Yılın on iki ayında satış"><g transform={`translate(${g / 2} ${y / 2})`}>
      {[1 / 3, 2 / 3, 1].map((k) => <circle key={k} r={U(top * k)} fill="none" className="fv-izgara" />)}
      {r.v.map((v, i) => <g key={i} className="s3b-dil" role="button" tabIndex={0} aria-pressed={i === now} aria-label={`${monLong(i)}: ${f(v)}, geçen yıl ${f(r.last[i])}`} data-tip={`${monLong(i)} · ${f(v)} · geçen yıl ${f(r.last[i])}`} onClick={() => pick(i)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(i) } }}>
        <path d={slice(r0, R, A(i) + b, A(i) + S - b)} fill={i === now ? "var(--fv-wash)" : "var(--fv-soft)"} /><path d={slice(r0, U(v), A(i) + b, A(i) + S - b)} fill={heat(r.idx[i])} stroke={i === now ? "var(--ty-ink)" : "none"} strokeWidth="2" strokeLinejoin="round" />
        <path d={arc(U(r.last[i]), A(i) + b * 2, A(i) + S - b * 2)} fill="none" stroke="var(--ty-ink)" strokeWidth="2" strokeLinecap="round" />
        {(() => { const [x, q] = spot(R + 24, A(i) + S / 2), [x2, q2] = spot(r0 + 25, A(i) + S / 2); return <><text x={x} y={q + 5} textAnchor="middle" className="s3b-ay" data-on={i === now || undefined}>{monAt(i)}</text>{R > 130 && (i === now || i === r.peak || i === r.dip) && <text x={x2} y={q2 + 4.5} textAnchor="middle" className="s3b-v" style={{ fill: over(r.idx[i]) }}>{cell.text(v)}</text>}</> })()}</g>)}
      {DAYS.filter((d) => d.key !== "bayram").map((d) => <path key={`${d.key}${d.a}`} d={arc(R + 6, A(Math.max(0, d.a)), A(Math.max(d.b, d.a + 0.16)))} fill="none" stroke="var(--fv-moon-ink)" strokeWidth="5" strokeLinecap="round" />)}
      <circle r={r0 - 6} fill="var(--ty-paper)" /><text y={-16} textAnchor="middle" className="s3b-o1">{monLong(now)}</text><text y={R < 170 ? 8 : 16} textAnchor="middle" className="s3b-o2" style={R < 170 ? { fontSize: 16 } : undefined}>{f(r.v[now])}</text>{r0 > 64 && R >= 170 && <text y={37} textAnchor="middle" className="s3b-o3">ortalamanın {num(r.idx[now], 1)} katı</text>}
    </g></svg>}</div>
  )
}
function Clock({ w, sel, unit, f, rows, put, query }) {
  const all = FAMILIES.map((x) => ({ id: x, family: x, ...lineOf(w, { family: x, region: sel.region }, unit) })), r = all.find((x) => x.family === (sel.family ?? rows[0].family)), at = query.ay != null ? Math.min(11, Math.max(0, Number(query.ay) || 0)) : r.peak, [isReady, setReady] = useReady(), ready = isReady(r.family)
  const list = PRODUCTS.map((p) => ({ ...p, ...lineOf(w, { code: p.code, region: sel.region }, unit) })).sort((a, b) => b.idx[at] - a.idx[at]), short = r.v[at] < r.v[r.peak]
  return (
    <>
      <ul className="s3b-l" aria-label="Aile seç">{all.map((x) => <li key={x.id}><button type="button" aria-pressed={x.family === r.family} data-tip={`Zirvesi ${monLong(x.peak)}`} onClick={() => put({ ay: undefined, ara: undefined, urun: undefined, aile: slug(x.family) })}><Pic family={x.family} s={44} /><span>{x.family}</span></button></li>)}</ul>
      <div className="fv-altin s3b">
        <Card light="cark" name={`${r.family} yılı`} side={<Key items={[["Tahmin", "kutu", "var(--fv-bar)"], ["Geçen yıl", "", "var(--ty-ink)"], ["Bayram", "kutu", "var(--fv-moon-ink)"]]} />}><div className="s3b-c"><Dial r={r} at={at} pick={(i) => put({ ay: i })} unit={unit} f={f} /></div></Card>
        <Card className="s3b-s" light="one-cikan" name={`${monLong(at)} ayında öne çıkanlar`}>
          <ul>{list.slice(0, 6).map((p) => <li key={p.code}><button type="button" onClick={() => openProduct(p.code, sel.region)}><Pic code={p.code} s={38} /><span><b>{p.name}</b><small>{f(p.v[at])}</small></span><strong data-tip="Ortalama aya göre">{num(p.idx[at], 1)}×</strong></button></li>)}</ul>
          <div className="s3b-h"><Icon of={PackageIcon} size={20} /><span><small>{short ? "Zirve" : monLong(at)} stoğu son gün</small><b>{due(readyBy(r.peak))}</b></span><Button size="sm" icon={ready ? Tick02Icon : undefined} aria-pressed={ready} onClick={() => markReady(setReady, r.family, !ready)}>{ready ? "Hazır" : "Hazır de"}</Button></div>
        </Card>
      </div>
    </>
  )
}

// ── Takvim: sezonlar, hazırlık günleri, kampanya ve bayramlar tek şeritte; her satırda üstte kampanya, altta sezon ──
const ROW = 62
function Band({ rows, events, pick, open, onFamily }) {
  const shared = events.filter((e) => !e.ev.family && !e.ev.code), [ref, { w: g }] = useSize(), tight = g < 620, L = tight ? 48 : 188, T = shared.length ? 84 : 56, y = T + rows.length * ROW + 4, X = (v) => L + (v / 12) * (g - L - 10), now = Math.max(0.02, monthPos(today())), bar = (q) => T + ROW * q + 44
  // Bileşen değil çağrı: her çizimde yeniden kurulsa açılan kart düğmesini kaybeder
  const camp = (e, top) => { const a = X(Math.max(0, monthPos(new Date(e.ev.date)))); return <button key={e.id} type="button" className="s3c-k" aria-label={e.label} data-kind={e.kind} data-light={`olay-${e.id}`} aria-pressed={open === e.id} style={{ left: a, top, minWidth: Math.max(24, X(e.len / 4.345) - X(0)), maxWidth: Math.max(24, g - a - 8) }} data-tip={`${e.label} · ${day(e.ev.date)}${e.kind === "zam" ? "" : ` · ${e.len} hafta`}`} onClick={(q) => pick({ id: e.id, el: q.currentTarget })}><Icon of={eventIcon(e.kind)} size={13} />{!tight && <span>{e.label}</span>}</button> }
  return (
    <div ref={ref} className="fv-cizgi" style={{ height: y }}>{g > 0 && <svg width={g} height={y} role="img" aria-label="Ailelerin yüksek sezonu, stok hazırlığı ve bayramlar">
      {DAYS.filter((d) => d.key !== "bayram").map((d) => { const a = Math.max(0, d.a), wide = X(Math.max(d.b, a + 0.2)) - X(a); return <g key={`${d.key}${d.a}`}><rect x={X(a)} width={wide} y={46} height={y - 46} fill="var(--fv-moon)" rx="6" opacity=".7" /><text x={X(a) + wide / 2} y={38} textAnchor="middle" className="s3c-t">{d.name.replace(" Bayramı", "")}</text></g> })}
      {MONTHS.map((x, i) => <g key={x.key}><line x1={X(i)} x2={X(i)} y1={46} y2={y} className="fv-izgara" /><text x={X(i + 0.5)} y={15} textAnchor="middle" className="fv-eks">{tight ? monAt(i)[0] : monAt(i)}</text></g>)}
      {rows.map((r, q) => { const mid = bar(q), on = seasonsOf(r.idx); return <g key={r.id}>
        {q > 0 && <line x1={0} x2={g} y1={T + ROW * q} y2={T + ROW * q} className="fv-izgara" />}<line x1={X(0)} x2={X(12)} y1={mid} y2={mid} stroke="var(--fv-track)" strokeWidth="4" strokeLinecap="round" />
        {on.map(([a, b]) => <g key={a}><rect x={X(a) + 2} width={Math.max(2, X(b) - X(a) - 4)} y={mid - 11} height={22} rx={11} fill="var(--fv-band)" />{r.peak + 0.5 >= a && r.peak + 0.5 <= b && <g><rect x={X(r.peak) + 2} width={X(r.peak + 1) - X(r.peak) - 4} y={mid - 11} height={22} rx={11} fill="var(--fv-cast)" />{!tight && <text x={X(r.peak + 0.5)} y={mid + 4.5} textAnchor="middle" className="s3c-z">zirve</text>}</g>}</g>)}
        {on[0] && <foreignObject x={X(Math.max(0.2, on[0][0] - LEAD / 30.4)) - 12} y={mid - 12} width="24" height="24"><span className="s3c-st"><Icon of={PackageIcon} size={14} /></span></foreignObject>}</g> })}
      <line x1={X(now)} x2={X(now)} y1={26} y2={y} stroke="var(--ty-ink)" strokeWidth="1.500" /><foreignObject x={X(now) - 11} y={22} width="22" height="22" style={{ overflow: "visible" }}><Orb size={22} look={{ x: 0.9, y: 0.3 }} /></foreignObject>
    </svg>}
      {g > 0 && rows.map((r, q) => <button key={r.id} type="button" className="s3c-ad" aria-label={r.family} style={{ top: T + ROW * q, height: ROW, width: L - 8 }} onClick={() => onFamily(r)} data-tip="Yıl saatinde aç"><Pic family={r.family} s={36} />{!tight && <span>{r.family}</span>}</button>)}
      {g > 0 && rows.map((r, q) => events.filter((e) => (e.ev.family ?? PRODUCTS.find((p) => p.code === e.ev.code)?.family) === r.family).map((e) => camp(e, T + ROW * q + 5)))}
      {g > 0 && shared.map((e) => camp(e, 52))}
    </div>
  )
}
function Strip({ w, sel, rows }) {
  const [pick, setPick] = useState(null), [isReady, setReady] = useReady(), events = w.stones().filter((s) => s.kind !== "takvim" && !s.past && touches(s.ev, sel)), chosen = pick && events.find((e) => e.id === pick.id)
  const jobs = rows.map((r) => { const s = seasonsOf(r.idx)[0], start = dateAt(s?.[0] ?? r.peak); return { family: r.family, start, by: addDays(start, -LEAD) } }).sort((a, b) => a.by - b.by), left = jobs.filter((j) => !isReady(j.family)).length
  return (
    <>
      <Card light="yillar" name="Sezonlar ve kampanyalar" side={<Key items={[["Yüksek sezon", "kutu", "var(--fv-band)"], ["Stok hazır olmalı", "kutu", "var(--ty-ink)"], ["Kampanya", "kutu", "var(--fv-camp)"]]} />}><div className="s3c-c"><Band rows={rows} events={events} open={pick?.id} pick={(p) => setPick((o) => (o?.id === p.id ? null : p))} onFamily={(r) => hop("mevsim", "takvim", "saat", { aile: slug(r.family), ay: r.peak })} /></div></Card>
      <Section name="Sıradaki hazırlıklar" note={left ? `${left} aile kaldı` : "hepsi hazır"} light="hazirlik">
        <ul className="fv-izg s3c-l" style={{ "--n": 3 }}>{jobs.map((j) => { const ok = isReady(j.family), late = j.by < today(); return <li key={j.family} data-ok={ok || undefined}><button type="button" role="checkbox" aria-checked={ok} aria-label={`${j.family} stoğu hazır`} onClick={() => markReady(setReady, j.family, !ok)}><Pic family={j.family} s={40} /><span><b>{j.family}</b><small>sezon {day(j.start)}</small></span><time data-late={(late && !ok) || undefined}>{late ? "Şimdi" : day(j.by)}</time><i className="fv-kutu">{ok && <Icon of={Tick02Icon} size={12} weight={2.6} />}</i></button></li> })}</ul>
      </Section>
      {chosen && pick.el && <EventPop key={chosen.id} s={chosen} el={pick.el} w={w} onClose={() => setPick(null)} />}
    </>
  )
}
