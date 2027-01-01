// İmza görseli: her uygulama kendi ışığında bir sırt. Soluk tepe her günkü, koyu tepe bugün; yüzler şu an içeride olanlar, girdikleri saatte durur.
import { useMemo, useState } from "react"
import { clock, Face, go, useSize } from "@tyro/ui"
import { bend } from "@tyro/ui/look.jsx"
import { APPS, closedOf, flows, liveIn, NOW, SLOTS, TODAY, userOf, useSel } from "@/state/index.js"
import { AppMark } from "@/look/parts.jsx"

const LANE = 66, PEAK = 92, TOP = 44, FACE = 30
/** Yükseklik kare köküne yakın büyür: küçük uygulamanın günü de okunur, gerçek sayı üstüne gelince yazar */
const rise = (v, top) => (v / top) ** 0.65 * PEAK
/** Yarım saatlik sayıları komşusuyla yumuşat: eğri basamak basamak inip çıkmasın */
const soft = (v) => v.map((x, i) => (v[i - 1] ?? x) * 0.25 + x * 0.5 + (v[i + 1] ?? x) * 0.25)

export function Ridges() {
  const [ref, { w }] = useSize(), all = useSel(flows), [hot, set] = useState(null), wide = w > 700
  const now = (NOW - TODAY) / 36e5, from = Math.max(0, Math.min(7, Math.floor(now) - 1)), to = Math.min(24, Math.max(21, Math.ceil(now) + 1)), L = wide ? 168 : 54, R = 14
  const X = (t) => L + ((t - from) / (to - from)) * (w - L - R), H = TOP + APPS.length * LANE + 30
  const rows = useMemo(() => APPS.map((a) => { const f = all[a.id] ?? { now: Array(SLOTS).fill(0), usual: Array(SLOTS).fill(0) }; return { a, now: soft(f.now), usual: soft(f.usual), raw: f } }), [all])
  const top = Math.max(...rows.flatMap((r) => [...r.now, ...r.usual]), 1), slots = Array.from({ length: SLOTS + 1 }, (_, i) => i / 2).filter((t) => t >= from && t <= to)
  const shape = (v, base, end) => { const p = slots.filter((t) => t <= end).map((t) => [X(t), base - rise(v[Math.min(SLOTS - 1, t * 2)] ?? 0, top)]); if (end < to && p.length) p.push([X(end), base - rise(v[Math.floor(end * 2)] ?? 0, top)]); return p }
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, i = Math.floor((y - TOP + 16) / LANE), t = from + ((x - L) / (w - L - R)) * (to - from); set(i >= 0 && i < rows.length ? { i, t: x >= L && t <= to ? Math.max(from, Math.floor(t * 2) / 2) : null } : null) }
  const cur = hot && hot.t != null && rows[hot.i]
  return <div ref={ref} className="fv-kart gb-sirt" data-light="sirtlar" style={{ height: H }} onPointerMove={move} onPointerLeave={() => set(null)}>{w > 0 && <>
    <svg width={w} height={H} aria-hidden="true">
      {slots.filter((t) => t % (wide ? 2 : 4) === 0 && t < to).map((t) => <text key={t} x={X(t)} y={H - 10} textAnchor={t === from ? "start" : "middle"} className="fv-eks">{String(t).padStart(2, "0")}</text>)}
      {rows.map((r, i) => { const base = TOP + (i + 1) * LANE, u = shape(r.usual, base, to), n = shape(r.now, base, now); return <g key={r.a.id} style={{ "--u": r.a.tone }} className="gb-serit" data-sonuk={(hot && hot.i !== i) || undefined}>
        <path className="gb-her" d={`${bend(u)}L${X(to)} ${base}L${X(from)} ${base}Z`} />
        {n.length > 1 && <><path className="gb-bu" d={`${bend(n)}L${n.at(-1)[0]} ${base}L${X(from)} ${base}Z`} /><path className="gb-uc" d={bend(n)} /></>}
        <line x1={L} x2={w - R} y1={base} y2={base} className="gb-taban" />
      </g> })}
      <line x1={X(now)} x2={X(now)} y1={22} y2={TOP + APPS.length * LANE} className="gb-an" /><text x={X(now)} y={15} textAnchor={X(now) > w - 60 ? "end" : "middle"} className="fv-eks" data-on="">{clock(new Date(NOW))}</text>
      {cur && <line x1={X(hot.t + 0.25)} x2={X(hot.t + 0.25)} y1={TOP + hot.i * LANE - 18} y2={TOP + (hot.i + 1) * LANE} className="gb-iz" />}
    </svg>
    {rows.map((r, i) => { const base = TOP + (i + 1) * LANE, live = liveIn(r.a.id), closed = closedOf(r.a.id); let edge = Infinity
      const spots = live.map((s) => { const x = Math.min(X(Math.max(from, (s.at - TODAY) / 36e5)), edge - FACE + 3, X(now) - FACE / 2 - 3); edge = x; return { s, x } })
      return <div key={r.a.id} className="gb-sira" style={{ top: base - LANE, height: LANE, "--u": r.a.tone }} data-sonuk={(hot && hot.i !== i) || undefined}>
        <button type="button" className="gb-ad" onClick={() => go("yetkiler", { gorunum: "uygulamalar", app: r.a.id })} aria-label={`${r.a.name}, ${live.length} kişi içinde`}><AppMark id={r.a.id} size={34} tip={wide ? false : undefined} />{wide && <span><b>{r.a.short}</b><small>{closed ? "Bakımda" : live.length ? `${live.length} kişi` : "Kimse yok"}</small></span>}</button>
        {spots.map(({ s, x }) => <span key={s.id} className="gb-yuz" style={{ left: x }}><i style={{ width: Math.max(0, X(now) - x) }} /><button type="button" aria-label={userOf(s.who).name} data-tip={`${userOf(s.who).name} · ${clock(new Date(s.at))}'den beri`} onClick={() => go(`kullanicilar/${s.who}`)}><Face name={userOf(s.who).name} size={FACE} tip={false} /></button></span>)}
      </div> })}
    {cur && <div className="gb-oku" style={{ left: X(hot.t + 0.25), top: TOP + hot.i * LANE - 20, "--u": cur.a.tone }} data-sag={X(hot.t) > w * 0.75 || undefined}>{clock(new Date(TODAY.getTime() + hot.t * 36e5))}{hot.t <= now && <b>{cur.raw.now[hot.t * 2]} kişi</b>}<small>her günkü {Math.round(cur.raw.usual[Math.min(SLOTS - 1, hot.t * 2)])}</small></div>}
  </>}</div>
}
