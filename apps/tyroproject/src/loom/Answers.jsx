// Sor'un çizimleri: cevap, tezgâhtan kesilmiş küçük bir kumaş parçasıdır. Hesap yapmaz, D'yi çizer.
import { Face, money, month, pct } from "@tyro/ui"
import { Swatch } from "../motif/Swatch.jsx"
import { MEMBER, MONTHS, PROJECT, when, yarn } from "../state/index.js"
import "./Answers.css"

const L = (p) => <path fill="none" vectorEffect="non-scaling-stroke" {...p} />
const list = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const wavy = (x0, x1, y, amp, seed, beat = 5) => { const n = Math.max(2, Math.round((x1 - x0) / beat)); let d = `M${x0} ${y}`; for (let i = 1; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, px = x0 + ((x1 - x0) * (i - 0.5)) / n, s = Math.sin(i * 2.4 + seed * 1.7); d += `Q${px.toFixed(2)} ${(y + amp * s).toFixed(2)} ${x.toFixed(2)} ${(y + (i === n ? 0 : amp * 0.3 * Math.cos(i + seed))).toFixed(2)}` } return d }

/** Bir kişinin haftaları: işi boyalı ip, boşu ışıklı tel. a..b sorulan dönem */
export function Strip({ D, p, a, b, pad = 2, h = 34 }) {
  const t = MEMBER.get(p), ws = list(a - pad, b + pad), n = ws.length, k = (h - 8) / 100, x = (w) => ((w - a + pad) / n) * 100, cut = Math.min(h, (t.base * k)), top = (h - cut) / 2, runs = new Map()
  const free = []
  for (const w of ws) {
    const c = D.cell(p, w); let y = c.v > 1 ? (h - (c.load + c.away) * k) / 2 : top
    for (const s of [...c.segs].sort((m, q) => m.w - q.w)) { const r = runs.get(s.id) ?? { s, pts: [] }; r.pts.push([w, y + (s.pct * k) / 2]); runs.set(s.id, r); y += s.pct * k }
    if (w >= a && w <= b && c.room > 4) free.push([w, y + c.away * k, c.room * k])
  }
  return (
    <svg className="pl-strip" viewBox={`0 0 100 ${h}`} preserveAspectRatio="none" style={{ height: h }} aria-hidden="true">
      {[0.14, 0.38, 0.62, 0.86].map((f, i) => <L key={f} d={wavy(0, 100, top + cut * f, 0.9, i, 9)} stroke="var(--ty-ink-4)" strokeWidth="0.8" opacity="0.5" />)}
      {free.map(([w, y, hh]) => <g key={w}><rect x={x(w)} y={y} width={100 / n + 0.2} height={hh} fill="var(--ty-light-hi)" opacity="0.5" /><L d={`M${x(w)} ${y + hh / 2}H${x(w + 1)}`} stroke="var(--ty-light)" strokeWidth="1.4" /></g>)}
      {[...runs.values()].map(({ s, pts }) => { const m = Math.max(1, Math.round((s.pct * k) / 3.2)); return list(0, m - 1).map((i) => { const o = ((i + 0.5) / m - 0.5) * s.pct * k, d = pts.map(([w, y], q) => `${q ? "L" : "M"}${x(w) + (q ? 1 : 0)} ${y + o}L${x(w + 1) - 1} ${y + o}`).join(""); return <g key={`${s.id}${i}`} opacity={pts[0][0] < a && pts.at(-1)[0] < a ? 0.5 : 1}><L d={d} stroke={`color-mix(in oklab, ${yarn(s.pr)} 72%, black)`} strokeWidth="2.6" /><L d={d} stroke={yarn(s.pr)} strokeWidth="1.7" /></g> }) })}
    </svg>
  )
}
/** Kim boş: her satır bir kişi, sağda boş payı */
export const Free = ({ D, rows, a, b }) => (
  <div className="pl-rows">
    {rows.map((r) => <div key={r.p}><Face name={MEMBER.get(r.p).name} size={24} tip={false} /><span>{MEMBER.get(r.p).name}</span><Strip D={D} p={r.p} a={a} b={b} /><b>{r.text ?? `%${Math.round(r.room)}`}</b></div>)}
  </div>
)
/** Ekibin makarası: bir hafta bir dilim, kalınlığı doluluk, cam tüp tam pay. ids: yalnız bu kişiler · mark: en dolu hafta */
export function Reel({ D, a = 0, b = 11, ids, mark }) {
  const ws = list(a, b), n = ws.length, v = ws.map((w) => D.occupancy(w, w, ids)), H = 84, mid = 40, R = 30, x = (i) => (i / n) * 100, edge = (up) => v.map((q, i) => { const r = mid + up * Math.max(0.06, q) * R; return [[x(i) + (i ? 0.9 : 0), r], [x(i + 1) - (i < n - 1 ? 0.9 : 0), r]] }).flat()
  const shape = `M${[...edge(-1), ...edge(1).reverse()].map((q) => q.map((k) => k.toFixed(2)).join(" ")).join("L")}Z`, months = MONTHS.filter((m) => m.w > a - 0.4 && m.w < b + 0.4), id = `reel${a}-${b}`
  return (
    <div className="pl-reel">
      <svg viewBox={`0 0 100 ${H}`} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <clipPath id={`${id}c`}><path d={shape} /></clipPath>
          <linearGradient id={`${id}g`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="color-mix(in oklab, var(--ty-light) 74%, black)" /><stop offset="0.3" stopColor="color-mix(in oklab, var(--ty-light) 62%, white)" /><stop offset="0.58" stopColor="var(--ty-light)" /><stop offset="1" stopColor="color-mix(in oklab, var(--ty-light) 62%, black)" /></linearGradient>
        </defs>
        <rect x="0.3" y={mid - R} width="99.4" height={2 * R} fill="var(--ty-well)" opacity="0.7" /><L d={`M0.3 ${mid - R}H99.7M0.3 ${mid + R}H99.7`} stroke="var(--ty-line-2)" strokeWidth="1" />
        <rect x="0" y={mid - 2.5} width="100" height="5" fill="var(--ty-ink)" />
        <g clipPath={`url(#${id}c)`}><rect width="100" height={H} fill={`url(#${id}g)`} />{list(0, 99).map((i) => <L key={i} d={`M${i} ${mid - R - 4}l1.1 ${2 * R + 8}`} stroke="rgb(0 0 0 / 0.26)" strokeWidth="1" />)}</g>
        <L d={`M0.3 ${mid - R - 6}V${mid + R + 6}M99.7 ${mid - R - 6}V${mid + R + 6}`} stroke="var(--ty-ink)" strokeWidth="4" strokeLinecap="round" />
      </svg>
      {months.map((m) => <span key={+m.date} style={{ left: `${Math.min(96, Math.max(3, ((m.w - a) / n) * 100))}%` }}>{month(m.date)}</span>)}
      {mark != null && <b style={{ left: `${((mark - a + 0.5) / n) * 100}%` }}>{pct(v[mark - a])}</b>}
    </div>
  )
}
/** Ekip: bölüm bölüm yan yana yüzler, adı ipucunda. teams: [bölüm, kişiler] */
export const Crowd = ({ teams }) => <div className="pl-crowd">{teams.map(([name, list]) => <div key={name}><span>{name}</span><div>{list.map((t) => <Face key={t.id} name={t.name} size={28} />)}</div><b>{list.length}</b></div>)}</div>
/** Kayabilecek taşlar: ırmaktaki kırmızı halkanın küçüğü, dolan kısmı ihtimal */
export const Rings = ({ rows }) => (
  <div className="pl-rows pl-rings">
    {rows.map((t) => <div key={t.id} style={{ "--yarn": yarn(t.pr) }}><svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="8" fill="var(--yarn)" /><circle cx="15" cy="15" r="12.4" fill="none" stroke="var(--ty-bad)" strokeWidth="2" opacity="0.24" /><circle cx="15" cy="15" r="12.4" fill="none" stroke="var(--ty-bad)" strokeWidth="2.6" strokeLinecap="round" pathLength="100" strokeDasharray={`${Math.round(t.late * 100)} 100`} transform="rotate(-90 15 15)" /></svg><span>{t.name}<i>{PROJECT.get(t.pr).name}</i></span><em>{when(t.d)}</em><b data-tone="bad">{pct(t.late)}</b></div>)}
  </div>
)
/** Sıkışanlar: satırın kabarması */
export const Hot = ({ D, bulges }) => (
  <div className="pl-rows">
    {bulges.slice(0, 5).map((b) => <div key={b.id}><Face name={MEMBER.get(b.p).name} size={24} tip={false} /><span>{MEMBER.get(b.p).name}</span><Strip D={D} p={b.p} a={b.w0} b={b.w1} pad={3} h={46} /><b data-tone={b.peak >= 1.2 ? "bad" : "warn"}>{pct(b.peak)}</b></div>)}
  </div>
)
/** Bitiş: her tel benzetimde çıkan bir gün; söz çizgisinin sağı geç */
export function Finish({ D, pr }) {
  const f = D.finish(pr), all = f.all
  if (!all) return <div className="pl-done" style={{ "--yarn": yarn(pr) }}><i /><b>{when(f.end)}</b></div>
  const q = (v) => all[Math.min(all.length - 1, Math.floor(all.length * v))], lo = Math.min(q(0), f.end) - 2, hi = Math.max(q(0.985), f.end + 4), n = 46, x = (d) => ((d - lo) / (hi - lo)) * 100, bins = new Array(n).fill(0)
  for (const d of all) bins[Math.min(n - 1, Math.max(0, Math.floor(((d - lo) / (hi - lo)) * n)))]++
  // Gün birikmesini yumuşat: komşularla ortala
  const soft = bins.map((v, i) => (v * 2 + (bins[i - 1] ?? 0) + (bins[i + 1] ?? 0)) / 4), top = Math.max(...soft)
  const spot = (d) => ({ left: `${Math.min(90, Math.max(8, x(d)))}%` })
  return (
    <div className="pl-finish">
      <em style={spot(f.end)}>söz {when(f.end)}</em>
      <svg viewBox="0 0 100 64" preserveAspectRatio="none" aria-hidden="true">
        <rect x={x(f.p50)} width={Math.max(1, x(f.p90) - x(f.p50))} y="0" height="64" fill="var(--ty-light-hi)" opacity="0.42" />
        {soft.map((v, i) => { const d = lo + ((i + 0.5) / n) * (hi - lo), h = (v / top) * 56; return h > 0.8 && <L key={i} d={`M${(i + 0.5) * (100 / n)} 63V${63 - h}`} stroke={d > f.end ? "var(--ty-bad)" : yarn(pr)} strokeWidth="3.4" strokeLinecap="round" /> })}
        <L d={`M${x(f.end)} 0V64`} stroke="var(--ty-ink)" strokeWidth="1.5" />
      </svg>
      <span style={spot(f.p50)}>{when(f.p50)}</span>{x(f.p90) - x(f.p50) > 15 && <span style={spot(f.p90)}>{when(f.p90)}</span>}
    </div>
  )
}
/** Risk: iplik uzadıkça ve dolaştıkça riskli */
export const Risk = ({ rows }) => (
  <div className="pl-rows pl-risk">
    {rows.map((p) => <div key={p.id}><span>{p.name}</span><svg className="pl-strip" viewBox="0 0 100 26" preserveAspectRatio="none" style={{ height: 26 }} aria-hidden="true">{[0, 1, 2].map((i) => <L key={i} d={wavy(0.5, Math.max(6, p.risk.v * 100), 13 + (i - 1) * 2.6, p.risk.v ** 2 * 13, i * 2.1, 6.5)} stroke={i === 1 ? yarn(p.id) : `color-mix(in oklab, ${yarn(p.id)} 78%, ${i ? "black" : "white"})`} strokeWidth="2" strokeLinecap="round" />)}</svg><b>{pct(p.risk.v)}</b></div>)}
  </div>
)
/** Harcama: dolan ip, tavan çizgisi; aşan kısım kızarır */
export function Spend({ rows }) {
  const top = Math.max(...rows.map((p) => Math.max(p.budget.eac, p.budget.cap))), x = (v) => (v / top) * 100
  return (
    <div className="pl-rows pl-risk">
      {rows.map(({ id, name, budget: b }) => <div key={id}><span>{name}</span><svg className="pl-strip" viewBox="0 0 100 26" preserveAspectRatio="none" style={{ height: 26 }} aria-hidden="true">
        <L d={`M0.5 13H${x(Math.min(b.eac, b.cap))}`} stroke="var(--ty-light-hi)" strokeWidth="9" opacity="0.55" /><L d={`M0.5 13H${Math.max(1, x(b.spent))}`} stroke={yarn(id)} strokeWidth="9" />
        {b.bust && <L d={`M${x(b.cap)} 13H${x(b.eac)}`} stroke="var(--ty-bad)" strokeWidth="9" />}<L d={`M${x(b.cap)} 3V23`} stroke="var(--ty-ink)" strokeWidth="1.5" /></svg><b data-tone={b.bust ? "bad" : undefined}>{money(b.eac)}</b></div>)}
    </div>
  )
}
/** Projeler numune olarak: kaç tane var */
export const Cloths = ({ rows }) => <div className="pl-cloths">{rows.map((p) => <span key={p.id} data-tip={p.name}><Swatch id={p.id} size={34} cell={1.6} /></span>)}</div>
/** Ya olursa: bitiş eski günden yeni güne uzar. rows: [{ id, from, to }] (gün) */
export function Stretch({ rows }) {
  const lo = Math.min(...rows.map((r) => Math.min(r.from, r.to))) - 6, hi = Math.max(...rows.map((r) => Math.max(r.from, r.to))) + 6, x = (d) => ((d - lo) / (hi - lo)) * 100, months = MONTHS.filter((m) => m.w * 7 > lo && m.w * 7 < hi)
  return (
    <div className="pl-rows pl-risk">
      {rows.map((r) => { const d = r.to - r.from, a = Math.min(r.from, r.to), b = Math.max(r.from, r.to); return (
        <div key={r.id} style={{ "--yarn": yarn(r.id) }}><span>{PROJECT.get(r.id).name}</span>
          <span className="pl-pull"><svg className="pl-strip" viewBox="0 0 100 26" preserveAspectRatio="none" style={{ height: 26 }} aria-hidden="true">{months.map((m) => <L key={m.w} d={`M${x(m.w * 7)} 0V26`} stroke="var(--ty-line-2, var(--ty-line))" strokeWidth="1" />)}<L d={`M0 13H${x(a)}`} stroke={yarn(r.id)} strokeWidth="4" strokeLinecap="round" /><L d={wavy(x(a), x(b), 13, 2.2, 1, 3)} stroke={d > 0 ? "var(--ty-bad)" : "var(--ty-good)"} strokeWidth="2.4" strokeLinecap="round" /></svg><i style={{ left: `${x(b)}%` }} data-tone={d > 0 ? "bad" : "good"} /></span>
          <b data-tone={d > 0 ? "bad" : "good"}>{d > 0 ? "+" : "−"}{Math.abs(d)} gün</b></div>) })}
    </div>
  )
}
