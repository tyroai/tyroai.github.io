// İş ekranlarının ortak parçaları: süzgeç satırı, küçük seyir, sütun ve köprü, özet şeridi, adım kolonları, toplu seçim, ayrıntı sayfası.
// Franchise ve Project aynı parçaları kullanır; renkler uygulamanın --fv-… değişkenlerinden gelir. import { Strip } from "@tyro/ui/work.jsx"
import { useEffect, useMemo, useState } from "react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { Button, Select } from "./controls.jsx"
import { axis, bend, Big, marks, Search } from "./look.jsx"
import { money, month, num, pct, tx } from "./lib/format.js"
import { useSize } from "./lib/hooks.js"
import { back } from "./lib/route.js"
import { Icon } from "./Icon.jsx"
import "./work.css"

// ── Süzgeç ──
/** Arama ve süzgeç satırı. picks: [{ key, label, all, options }] */
export function SiftBar({ sift, hits, find = tx("Ara", "Search"), picks = [], children, end }) {
  return (
    <div className="fv-bar" data-light="suzgec">
      {find && <Search value={sift.q} onChange={(q) => sift.set({ q: q || null })} hits={hits ?? (() => [])} placeholder={find} />}
      <div className="fv-suz">{picks.map((p) => <Select key={p.key} label={p.label} all={p.all} options={p.options} value={sift[p.key] ?? null} onChange={(v) => sift.set({ [p.key]: v })} />)}{children}{sift.on && <Button kind="ghost" icon={Cancel01Icon} onClick={sift.clear}>{tx("Temizle", "Clear")}</Button>}<span className="ty-gap" />{end}</div>
    </div>
  )
}
/** Sayılı süzgeç hapları: [{ id, label, n, tone }] */
export const Pills = ({ items, value, onPick, label }) => <div className="fw-hapla" role="group" aria-label={label}>{items.map((x) => <button key={x.id} type="button" className="fv-hap" aria-pressed={value === x.id} data-tip={x.tip} onClick={() => onPick(value === x.id ? null : x.id)}>{x.tone && <i style={{ background: x.tone }} />}{x.label}{x.n != null && <b>{num(x.n)}</b>}</button>)}</div>

export const More = ({ children, onClick, icon }) => <button type="button" className="fv-more" onClick={onClick}>{children}{icon && <Icon of={icon} size={14} />}</button>

// ── Grafikler ──
/** Küçük seyir: son nokta işaretli */
export function Trend({ data, w = 84, h = 26, tone, fill }) {
  const v = data.length > 1 ? data : [0, 0], lo = Math.min(...v), hi = Math.max(...v), r = hi - lo || 1, p = v.map((x, i) => [2 + (i / (v.length - 1)) * (w - 6), h - 3 - ((x - lo) / r) * (h - 7)]), up = v[v.length - 1] >= v[0], c = tone ?? (up ? "var(--fv-pos)" : "var(--fv-neg)"), end = p[p.length - 1]
  return <svg className="fw-seyir" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">{fill && <path d={`${bend(p)}L${end[0]} ${h}L2 ${h}Z`} style={{ fill: c, stroke: "none", opacity: 0.1 }} />}<path d={bend(p)} style={{ stroke: c }} /><circle cx={end[0]} cy={end[1]} r="2.600" fill={c} /></svg>
}
export const Bar = ({ v, tone }) => <i className="fw-cubuk" style={tone ? { "--tone": tone } : undefined}><u style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%` }} /></i>

/**
 * Ay sütunları. months: [{ m, parts: [alt, üst], was, live }] · tones: [renk…] · on: seçili ay · was: geçen yılın çentiği
 * card(ay): sütunun üstündeki küçük kart · dateOf(m): ayın tarihi (m zaten tarihse gerekmez)
 */
export function Columns({ months, tones, on, onPick, f = money, card, label, half, dateOf = (m) => m }) {
  const [ref, { w: g, h: y }] = useSize(), [hot, setHot] = useState(null), L = 62, R = 10, B = 26, T = 14, sumOf = (x) => x.parts.reduce((s, v) => s + Math.max(0, v), 0), top = Math.max(...months.map((x) => Math.max(sumOf(x), x.was ?? 0)), 1) * 1.05, step = (g - L - R) / months.length, X = (i) => L + (i + 0.5) * step, Y = (v) => T + (1 - v / top) * (y - T - B), w = Math.min(34, step * 0.6), read = axis(f), at = hot ?? on, i0 = at == null ? -1 : months.findIndex((x) => x.m === at)
  return (
    <div ref={ref} className="fw-sut" onMouseLeave={() => setHot(null)}>{g > 0 && y > 40 && <>
      <svg width={g} height={y} role="img" aria-label={label}>
        {i0 >= 0 && <rect x={X(i0) - step / 2 + 1.5} width={step - 3} y={4} height={y - 8} rx="10" fill="var(--fv-wash)" />}
        {marks(top, 4).map((v) => <g key={v}><line x1={L} x2={g - R} y1={Y(v)} y2={Y(v)} className="fv-izgara" /><text x={L - 9} y={Y(v) + 4} textAnchor="end" className="fv-eks">{read(v)}</text></g>)}
        {months.map((x, i) => { let base = 0; const d = dateOf(x.m), n = x.parts.length; return <g key={x.m} opacity={half && i === months.length - 1 ? 0.55 : 1}>
          {x.parts.map((v, k) => { const a = base, b = (base += Math.max(0, v)), last = x.parts.slice(k + 1).every((z) => z <= 0), q = Y(a) - Y(b) - (k ? 2 : 0); return q > 0.5 && <path key={k} data-i={k} fill={tones[k]} d={last ? `M${X(i) - w / 2} ${Y(a) - (k ? 2 : 0)}v${-Math.max(0, q - 4)}q0-4 4-4h${w - 8}q4 0 4 4v${Math.max(0, q - 4)}Z` : `M${X(i) - w / 2} ${Y(a) - (k ? 2 : 0)}h${w}v${-q}h${-w}Z`} /> })}
          {x.was != null && <line x1={X(i) - w / 2 - 3} x2={X(i) + w / 2 + 3} y1={Y(x.was)} y2={Y(x.was)} className="fw-gecen" />}
          {(step > 30 || (i - months.length + 1) % Math.ceil(30 / step) === 0) && <text x={X(i)} y={y - 8} textAnchor="middle" className="fv-eks" data-on={i === i0 || undefined}>{d.getMonth() === 0 && i ? d.getFullYear() : month(d)}</text>}{n === 0 && null}</g> })}
      </svg>
      <div className="fv-hits" style={{ left: L, right: R }}>{months.map((x) => <button key={x.m} type="button" aria-pressed={x.m === on} aria-label={`${month(dateOf(x.m), true)} ${dateOf(x.m).getFullYear()}: ${f(sumOf(x))}`} onMouseEnter={() => setHot(x.m)} onFocus={() => setHot(x.m)} onBlur={() => setHot(null)} onClick={() => onPick?.(x.m)} />)}</div>
      {card && hot != null && i0 >= 0 && <div className="fv-balon" data-sol={X(i0) > g * 0.6 || undefined} style={{ left: X(i0), top: 12, pointerEvents: "none" }}>{card(months[i0])}</div>}
    </>}</div>
  )
}
/** Köprü: [{ label, v, kind: "tam" | "art" | "az", tone, tip }] soldan sağa birikir; tam olan yerden başlar */
export function Bridge({ steps, f = money, onPick, label, from = 0 }) {
  const [ref, { w: room, h: y }] = useSize(), L = 8, R = 8, B = 42, T = 26, g = room && Math.max(room, steps.length * 74)
  let run = 0
  const bars = steps.map((s) => { if (s.kind === "tam") { run = s.v; return { ...s, a: 0, b: s.v } } const a = run; run += s.kind === "az" ? -Math.abs(s.v) : Math.abs(s.v); return { ...s, a: Math.min(a, run), b: Math.max(a, run) } }), top = Math.max(...bars.map((b) => b.b), 1), lo = from * Math.min(...bars.map((b) => (b.kind === "tam" ? b.b : b.a))), step = (g - L - R) / bars.length, w = Math.min(92, step * 0.62), X = (i) => L + (i + 0.5) * step, Y = (v) => T + (1 - (Math.max(v, lo) - lo) / (top - lo || 1)) * (y - T - B)
  // Uzun ad iki satıra bölünür, yine sığmazsa kısalır
  const fit = (s) => { const n = Math.floor(step / 6.6), cut = (q) => (q.length > n ? `${q.slice(0, n - 1).trim()}…` : q); if (s.length <= n || !s.includes(" ")) return [cut(s)]; const at = [...s.matchAll(/ /g)].map((q) => q.index).sort((p, q) => Math.abs(p - s.length / 2) - Math.abs(q - s.length / 2))[0]; return [cut(s.slice(0, at)), cut(s.slice(at + 1))] }
  return (
    <div ref={ref} className="fw-sut" data-kay={g > room || undefined}>{g > 0 && y > 60 && <svg width={g} height={y} role="img" aria-label={label}>
      <line x1={L} x2={g - R} y1={Y(lo)} y2={Y(lo)} stroke="var(--ty-line-2)" />
      {bars.map((b, i) => { const q = Math.max(3, Y(b.a) - Y(b.b)), t = Y(b.b), end = b.kind === "az" ? b.a : b.b; return <g key={b.label} onClick={onPick && (() => onPick(b))} style={onPick && { cursor: "pointer" }} data-tip={b.tip}>
        <rect x={X(i) - w / 2} y={t} width={w} height={q} rx="6" fill={b.tone ?? (b.kind === "tam" ? "var(--fv-past)" : b.kind === "art" ? "var(--fv-pos)" : "var(--fv-neg)")} />
        {b.kind === "tam" && lo > 0 && <path d={`M${X(i) - w / 2 - 4} ${Y(lo) - 17}l${w / 4 + 2} 6 ${w / 4 + 2} -6 ${w / 4 + 2} 6 ${w / 4 + 2} -6`} fill="none" stroke="var(--ty-paper)" strokeWidth="4" />}
        {i < bars.length - 1 && <line x1={X(i) + w / 2 + 2} x2={X(i + 1) - w / 2 - 2} y1={Y(end)} y2={Y(end)} stroke="var(--ty-ink-4)" strokeDasharray="2 4" />}
        <text x={X(i)} y={t - 8} textAnchor="middle" fontSize="12.500" fontWeight="560" fill="var(--ty-ink)">{b.kind === "art" ? "+" : b.kind === "az" ? "−" : ""}{f(Math.abs(b.v))}</text>
        <text y={y - 22} textAnchor="middle" className="fv-eks" style={{ fill: "var(--ty-ink-2)" }}>{(b.note ? [b.label] : fit(b.label)).map((s, k) => <tspan key={k} x={X(i)} dy={k * 14}>{s}</tspan>)}</text>{b.note && <text x={X(i)} y={y - 7} textAnchor="middle" className="fv-eks" fontSize="11">{b.note}</text>}</g> })}
    </svg>}</div>
  )
}

// ── Masa ──
/** Özet şeridi; `onClick` verilen kutu süzgeçtir. items: [{ id, name, v, up, note, tone, on, onClick, tip }] */
export const Strip = ({ items }) => <div className="fw-olcu fw-serit" style={{ "--n": items.length }} data-light="ozet">{items.map((k) => { const inner = <><label>{k.name}</label><Big>{k.v}</Big><p>{k.up}{k.note && <span>{k.note}</span>}</p></>; return k.onClick ? <button key={k.id} type="button" aria-pressed={!!k.on} data-t={k.tone} data-tip={k.tip} onClick={k.onClick}>{inner}</button> : <div key={k.id} data-t={k.tone} data-tip={k.tip}>{inner}</div> })}</div>

/**
 * Kolonlar: çok kayıtta da açılır; her kolon ilk `step` kartı çizer, kalanı isteyince getirir.
 * lanes: [{ id, name, note, tone, mark, items, act }] · card(x, lane) · onDrop(x, lane) · can(x, lane): bu kart buraya bırakılır mı
 */
export function Lanes({ lanes, card, id = (x) => x.id, onDrop, can = () => true, step = 14, empty = tx("Boş", "Empty"), label }) {
  const [held, setHeld] = useState(null), [over, setOver] = useState(null)
  return <div className="fw-kolonlar" role="list" aria-label={label} data-tut={held ? "" : undefined} data-light="kolonlar">{lanes.map((l) => { const ok = held && held.lane !== l.id && can(held.x, l); return (
    <section key={l.id} role="listitem" className="fw-kolon" data-al={ok || undefined} data-ust={(ok && over === l.id) || undefined} style={{ "--tone": l.tone }}
      onDragOver={ok ? (e) => { e.preventDefault(); setOver(l.id) } : undefined} onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(null)} onDrop={(e) => { e.preventDefault(); if (ok) onDrop(held.x, l); setHeld(null); setOver(null) }}>
      <header>{l.mark ?? <i />}<h3>{l.name}</h3><b>{num(l.items.length)}</b><small>{l.note}</small>{l.act}</header>
      <Column items={l.items} step={step} empty={empty} render={(x) => <div key={id(x)} className="fw-kart2" data-light={`kart-${id(x)}`} draggable={onDrop ? true : undefined} onDragStart={onDrop && ((e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", id(x)); setTimeout(() => setHeld({ x, lane: l.id }), 0) })} onDragEnd={() => { setHeld(null); setOver(null) }} data-tutuk={(held && id(held.x) === id(x)) || undefined}>{card(x, l)}</div>} />
    </section>) })}</div>
}
function Column({ items, step, render, empty }) {
  const [n, setN] = useState(step)
  useEffect(() => setN(step), [step])
  return <div className="fw-kolon-ic">{items.length ? items.slice(0, n).map(render) : <p className="fw-bos">{empty}</p>}{items.length > n && <button type="button" className="fw-daha" onClick={() => setN((k) => k + step * 2)}>{tx(`${num(items.length - n)} kayıt daha`, `${num(items.length - n)} more`)}</button>}</div>
}

/** Toplu seçim: [seçilenler, { has, flip, all, clear, state }] · rows değişince olmayanlar düşer */
export function usePicks(rows) {
  const [set, setSet] = useState(() => new Set()), live = useMemo(() => rows.filter((r) => set.has(r.id)), [rows, set])
  return [live, { has: (id) => set.has(id), flip: (id) => setSet((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n }), all: () => setSet(live.length === rows.length ? new Set() : new Set(rows.map((r) => r.id))), clear: () => setSet(new Set()), every: rows.length > 0 && live.length === rows.length, some: live.length > 0 && live.length < rows.length }]
}
export const Check = ({ on, some, onChange, label }) => <input type="checkbox" className="fw-kutucuk" checked={!!on} ref={(el) => { if (el) el.indeterminate = !!some }} onChange={onChange} onClick={(e) => e.stopPropagation()} aria-label={label} />
/** Tablonun ilk sütunu */
export const pickColumn = (picks, { can = () => true, name = (r) => r.name } = {}) => ({ key: "sec", sort: false, width: "3rem", title: <Check on={picks.every} some={picks.some} onChange={picks.all} label={tx("Hepsini seç", "Select all")} />, get: () => "", render: (r) => can(r) && <Check on={picks.has(r.id)} onChange={() => picks.flip(r.id)} label={tx(`${name(r)} seç`, `Select ${name(r)}`)} /> })
/** Seçim çubuğu: kaç kayıt, ne kadar, ne yapılacak */
export const PickBar = ({ n, text, onClear, children }) => n > 0 && <div className="fw-secim" role="status"><span>{num(n)} {tx("seçili", "selected")}{text && <small>{text}</small>}</span>{children}<button type="button" aria-label={tx("Seçimi bırak", "Clear selection")} onClick={onClear}>×</button></div>
/** Küçük kapatılır etiket: bağlantıyla gelen süzgeç */
export const Only = ({ children, onClear }) => <span className="fv-only">{children}<button type="button" aria-label={tx("Kaldır", "Remove")} onClick={onClear}>×</button></span>
/** Kaçma olasılığı: renk ve çubuk */
export const Risk = ({ v, tip }) => <span className="fw-risk" data-t={v >= 0.4 ? "kotu" : v >= 0.2 ? "uyari" : undefined} data-tip={tip}><i><u style={{ width: `${Math.min(1, v) * 100}%` }} /></i>{pct(v)}</span>

/** Pano rakamı: ad, değer, değişim, küçük seyir; basınca ilgili sayfa açılır */
export const Kpi = ({ name, v, up, note, data, tone, onClick, light, tip }) => <button type="button" className="fw-kpi" onClick={onClick} data-light={light} data-tip={tip}><label>{name}</label><Big>{v}</Big><p>{up}<span>{note}</span></p>{data && <Trend data={data} w={74} h={30} tone={tone} fill />}</button>
/** Yapılacaklar: [{ id, mark, name, text, value, tone, label, open, run }] */
export const Jobs = ({ list, n = 99, big, empty = tx("Bugün bakılacak iş kalmadı", "Nothing left for today") }) => list.length ? <ul className="fv-jobs" data-big={big || undefined}>{list.slice(0, n).map((j) => <li key={j.id} data-light={`is-${j.id}`}><button type="button" className="fv-job-go" onClick={j.open}>{j.mark}<span><b>{j.name}</b><small>{j.text}</small></span></button><em data-t={j.tone}>{j.value}</em><Button size="sm" onClick={j.run}>{j.label}</Button></li>)}</ul> : <p className="fw-bos">{empty}</p>

// ── Ayrıntı sayfası ──
/** tabs: [{ id, label, n }] · kpis: [{ name, v, up, note, data, onClick, tip }] · home: geri dönülecek liste · setQuery: routeOf'tan gelen */
export function Detail({ home, setQuery, mark, name, tags, sub, acts, kpis = [], tabs, tab, children, tall, className = "" }) {
  return (
    <div className={`fv-page fw-ayrinti ${className}`} data-uzun={tall || undefined}>
      <header className="fw-kunye">
        {home && <Button kind="ghost" icon={ArrowLeft01Icon} tip={tx("Geri", "Back")} aria-label={tx("Geri", "Back")} onClick={() => back(home)} />}
        <span className="fw-kunye-im">{mark}</span>
        <div className="fw-kunye-ad"><h2>{name}</h2><p>{tags}{sub && <span>{sub}</span>}</p></div>
        <div className="fw-kunye-is">{acts}</div>
      </header>
      {kpis.length > 0 && <div className="fw-olcu" style={{ "--n": kpis.length }} data-light="olculer">{kpis.map((k) => { const inner = <><label>{k.name}</label><Big>{k.v}</Big><p>{k.up}{k.note && <span>{k.note}</span>}</p>{k.data && <Trend data={k.data} w={66} h={26} tone="var(--fv-cast)" fill />}</>; return k.onClick ? <button key={k.name} type="button" onClick={k.onClick} data-tip={k.tip}>{inner}</button> : <div key={k.name} data-tip={k.tip}>{inner}</div> })}</div>}
      {tabs && <div className="fw-sekme" role="tablist" data-light="sekmeler">{tabs.map((t) => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setQuery({ sekme: t.id === tabs[0].id ? null : t.id, q: null })}>{t.label}{t.n != null && <small>{t.n}</small>}</button>)}</div>}
      <div className="fw-ayrinti-ic">{children}</div>
    </div>
  )
}
