// Ticaret haritası: kâğıt harita gibi beyaz derin su, mavi sığlık, kum rengi kara. Çizgi yükün yolu, gövde taşıtın bugünkü yeri (gemi, kutu, tır, tren, uçak),
// halka bekleyişin yaktığı para. Alttaki gün kolu sürüklenince bütün filo o güne yürür.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import PauseIcon from "@hugeicons/core-free-icons/PauseIcon"
import PlayIcon from "@hugeicons/core-free-icons/PlayIcon"
import { Button, hideTip, lightTarget, money, showTip, Slider, tipBox, useCalm, usePhone, useSize, useSpring } from "@tyro/ui"
import { Key } from "@tyro/ui/look.jsx"
import { Pills } from "@tyro/ui/work.jsx"
import { useTheme } from "@/hooks/useTheme"
import { useWatch } from "../state/model.js"
import { moment } from "../state/view.js"
import { DAY, fmtDay, fmtDayLong, fmtTons, HOUR } from "../state/time.js"
import { tx, word } from "../state/words.js"
import { cargoTone } from "../lens/Hull.jsx"
import { Deck } from "../marks.jsx"
import { modeOf, sails } from "../state/modes.js"
import { along, boxOf, COAST, countryOf, fit, portAt, spot, stopOf, wayOf, zoneOf } from "./geo.js"
import "./map.css"

const usd = (v) => money(v, "USD"), TAU = Math.PI * 2
const names = () => ({ dunya: tx("Dünya", "World"), avrupa: tx("Avrupa", "Europe"), asya: tx("Asya", "Asia"), afrika: tx("Afrika", "Africa"), amerika: tx("Amerika", "Americas") })
const state = (m) => { const W = modeOf(m.s); return { plan: tx("Yükleme bekliyor", "Waiting to load"), load: tx("Yüklüyor", "Loading"), sea: W.go, wait: m.over ? `${W.wait}, ${W.burning.toLocaleLowerCase(tx("tr", "en"))}` : W.wait, berth: W.out }[m.stage] }
/** Yolda mı: gemi dışında serbest kalan yük de yürür */
const moves = (m) => m.stage === "sea" || (m.stage === "berth" && !sails(m.s) && m.stop < 1)

/** Kıyı ve sığlık: köşeler yumuşar, kara kâğıttan kesilmiş gibi durur */
function paint(cv, { w, h, v, tone }) {
  const dpr = Math.min(2, devicePixelRatio || 1), c = cv.getContext("2d"), path = new Path2D()
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr) }
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h)
  for (const ring of COAST) {
    const q = ring.map(([x, y]) => [x * v.k + v.x, y * v.k + v.y]), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = mid(q[q.length - 1], q[0])
    path.moveTo(s[0], s[1]); q.forEach((p, i) => { const m = mid(p, q[(i + 1) % q.length]); path.quadraticCurveTo(p[0], p[1], m[0], m[1]) }); path.closePath()
  }
  c.strokeStyle = tone.grid; c.lineWidth = 1
  for (let lon = -120; lon <= 160; lon += 20) { const x = Math.round(lon * v.k + v.x) + 0.5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke() }
  for (let y = -80; y <= 60; y += 20) { const q = Math.round(y * v.k + v.y) + 0.5; c.beginPath(); c.moveTo(0, q); c.lineTo(w, q); c.stroke() }
  c.lineJoin = "round"; const z = Math.sqrt(v.k / 3.2)
  for (const [width, t] of [[24 * z, tone.s1], [14 * z, tone.s2], [6 * z, tone.s3]]) { c.lineWidth = width; c.strokeStyle = t; c.stroke(path) }
  c.fillStyle = tone.land; c.fill(path); c.lineWidth = 1.1; c.strokeStyle = tone.coast; c.stroke(path)
}

/** ships: çizilecek gemiler · open: açık gemi · onOpen(id) */
export function SeaMap({ ships, open, onOpen }) {
  const w = useWatch(), phone = usePhone(), calm = useCalm(), { theme } = useTheme(), [ref, { w: W, h: H }] = useSize(), cv = useRef(null), rects = useRef({})
  const at = moment.use((m) => m.at), asked = moment.use((m) => m.zone), hover = moment.use((m) => m.hover), [play, setPlay] = useState(false)
  // Hepsi tek bölgedeyse (yalnız tırlar gibi) harita oraya yaklaşır
  const home = useMemo(() => zoneOf(ships.map((s) => wayOf(s.from, s.to, s.mode))), [ships]), zone = asked ?? home
  const b = boxOf(zone), [x0, y0, x1, y1] = useSpring(b, { stiffness: 120, damping: 24 }), v = useMemo(() => fit([x0, y0, x1, y1], W || 1, H || 1), [x0, y0, x1, y1, W, H])
  const from = w.today - 14 * DAY, to = w.today + 42 * DAY

  useLayoutEffect(() => {
    if (!W || !H) return
    const css = getComputedStyle(ref.current), g = (n) => css.getPropertyValue(n).trim()
    paint(cv.current, { w: W, h: H, v, tone: { grid: g("--td-grid"), s1: g("--td-s1"), s2: g("--td-s2"), s3: g("--td-s3"), land: g("--td-land"), coast: g("--td-coast") } })
  }, [W, H, v, theme]) // eslint-disable-line

  // Oynat: günde bir adım, sonda durur
  useEffect(() => {
    if (!play) return undefined
    let id, last = performance.now()
    const step = (n) => { const dt = Math.min(60, n - last); last = n; let end = false; moment.set((m) => { const t = (m.at ?? w.now) + dt / 1000 * 2.4 * DAY; end = t >= to; return { ...m, at: Math.min(to, t) } }); if (end) setPlay(false); else id = requestAnimationFrame(step) }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [play]) // eslint-disable-line
  useEffect(() => () => { hideTip(); moment.set((m) => ({ ...m, hover: null })) }, [])

  // Her gemi: yolu, yeri; aynı limandakiler yan yana demirler
  const marks = useMemo(() => {
    const list = ships.map((s) => { const way = wayOf(s.from, s.to, s.mode), stop = stopOf(way, s), p = spot(s, at, w.now, stop); if (!p) return null; const q = along(way, p.f), m = { s, ...p, stop, way, q, x: q.x * v.k + v.x, y: q.y * v.k + v.y }; return { ...m, a: moves(m) ? q.a : -24 } }).filter(Boolean)
    const still = list.filter((m) => !moves(m)), groups = new Map()
    for (const m of still) { const k = Math.round(m.x / 17) + ":" + Math.round(m.y / 17); groups.set(k, [...(groups.get(k) ?? []), m]) }
    for (const g of groups.values()) g.sort((a, c) => c.burnt - a.burnt).forEach((m, i) => { const r = g.length > 1 ? 21 : 15, t = (g.length > 1 ? -0.5 + i * (TAU / Math.max(3.4, g.length)) : 0.35); m.x += Math.cos(t) * r; m.y += Math.sin(t) * r })
    // Kalabalık yerde taşıt küçülür, para yakmıyorsa adını da saklar; üstüne gelince ya da bölgeye yaklaşınca söyler
    for (const m of list) m.tight = list.filter((o) => o !== m && Math.hypot(o.x - m.x, o.y - m.y) < 46).length > 2
    return list
  }, [ships, at, w.now, v])

  // Adlar: önce işi olanlar; birbirine ve gemilere değmeyen ilk yere yazılır
  const labels = useMemo(() => {
    const taken = [[0, H - 50, Math.min(W, 420), H], ...marks.map((m) => [m.x - 13, m.y - 9, m.x + 13, m.y + 9])], seen = marks.filter((m) => m.x > 0 && m.x < W && m.y > 0 && m.y < H), out = [], hit = (r) => r[0] < 4 || r[2] > W - 4 || r[1] < 4 || r[3] > H - 4 || taken.some((t) => r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1])
    const rank = (m) => (m.s.id === open || m.s.id === hover ? 1e9 : 0) + m.burnt + (m.s.needs.length ? 5e5 : 0) + ({ wait: 4, berth: 3, sea: 2, load: 1 }[m.stage] ?? 0)
    for (const m of seen.sort((a, c) => rank(c) - rank(a))) {
      if (m.tight && !m.over && m.s.id !== open && m.s.id !== hover) continue
      const note = m.burnt > 500 ? usd(m.burnt) : "", tw = Math.max(m.s.label.length * 6.3, note.length * 6.6) + 4, th = note ? 27 : 14
      // Yakın yer doluysa ad biraz uzağa yazılır, ince bir çizgi gemisine bağlar
      const near = [[m.x + 17, m.y - th / 2, "start"], [m.x - 17 - tw, m.y - th / 2, "end"], [m.x - tw / 2, m.y - 18 - th, "middle"], [m.x - tw / 2, m.y + 18, "middle"]], far = [44, 66, 92].flatMap((r) => [0.25, 0.75, 1.25, 1.75, 0.5, 1.5].map((k) => { const cx = m.x + Math.cos(k * Math.PI) * r * 1.3, cy = m.y + Math.sin(k * Math.PI) * r, left = Math.cos(k * Math.PI) < -0.1, mid = Math.abs(Math.cos(k * Math.PI)) < 0.1; return [mid ? cx - tw / 2 : left ? cx - tw : cx, cy - th / 2, mid ? "middle" : left ? "end" : "start", [cx, cy + (mid ? (cy < m.y ? th / 2 : -th / 2) : 0)]] }))
      const spots = [...near, ...(rank(m) > 1e5 ? far : [])], at1 = spots.find(([x, y]) => !hit([x, y, x + tw, y + th]))
      if (!at1) continue
      const [x, y, anchor, tie] = at1; taken.push([x - 2, y - 1, x + tw + 2, y + th + 1])
      out.push({ m, note, anchor, tie, x: anchor === "start" ? x : anchor === "end" ? x + tw : x + tw / 2, y: y + 11 })
    }
    const ports = new Map(); for (const m of marks) for (const p of new Set([m.s.to, m.s.from, m.s.at])) ports.set(p, (ports.get(p) ?? 0) + (p === m.s.to ? 2 : 1))
    const dots = [...ports].sort((a, c) => c[1] - a[1]).map(([name]) => { const q = portAt(name), x = q[0] * v.k + v.x, y = q[1] * v.k + v.y, tw = name.length * 5.8, side = [[x + 7, "start"], [x - 7 - tw, "end"]].find(([l]) => !hit([l, y - 7, l + tw, y + 7])); if (side) taken.push([side[0], y - 7, side[0] + tw, y + 7]); return { name, x, y, text: side && { x: side[1] === "start" ? side[0] : side[0] + tw, anchor: side[1] } } })
    return { ships: out, dots }
  }, [marks, W, H, v, open, hover])

  for (const m of marks) rects.current[m.s.id] = m
  useEffect(() => { const off = ships.map((s) => lightTarget(`ship:${s.id}`, () => { const m = rects.current[s.id], r = ref.current?.getBoundingClientRect(); return m && r?.width ? { left: r.left + m.x - 24, top: r.top + m.y - 20, width: 48, height: 40 } : null })); return () => off.forEach((f) => f()) }, [ships]) // eslint-disable-line

  const on = hover ?? open, line = (pts) => { const q = pts.map(([x, y]) => [x * v.k + v.x, y * v.k + v.y]), f = (n) => n.toFixed(1); return q.length < 3 ? q.map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(y)}`).join("") : `M${f(q[0][0])} ${f(q[0][1])}${q.slice(1, -1).map(([x, y], i) => { const n = q[i + 2], e = i + 2 === q.length - 1; return `Q${f(x)} ${f(y)} ${f(e ? n[0] : (x + n[0]) / 2)} ${f(e ? n[1] : (y + n[1]) / 2)}` }).join("")}` }
  const tell = (e, m) => { moment.set((z) => ({ ...z, hover: m.s.id })); const r = e.currentTarget.getBoundingClientRect(); showTip(r.left + r.width / 2, r.top - 6, tipBox(m.s.label, [[state(m), ""], [`${m.s.from} → ${m.s.to}`, ""], [word(m.s.cargo), fmtTons(m.s.tons)], ...(m.stage === "sea" ? [[m.s.at === m.s.to ? tx("Varış", "Arrives") : m.s.at, fmtDay(m.s.notice)]] : []), ...(m.burnt > 500 ? [[tx("Bekleme bedeli", "Waiting cost"), usd(m.burnt), "var(--ty-bad)"]] : [])])) }
  const away = () => { hideTip(); moment.set((z) => ({ ...z, hover: null })) }
  const burn = marks.reduce((a, m) => a + m.burnt, 0), inZone = (z) => { const [a, t, c, d] = boxOf(z); return marks.filter((m) => m.q.x >= a && m.q.x <= c && m.q.y >= t && m.q.y <= d).length }
  return (
    <div className="td-harita">
      <div className="td-su" ref={ref} data-uzak={on ? "" : undefined}>
        <canvas ref={cv} aria-hidden="true" />
        {W > 0 && H > 0 && <svg width={W} height={H} role="group" aria-label={tx("Sevkiyatların haritası", "Map of the shipments")}>
          {marks.map((m) => { const q = [m.q.x, m.q.y], i = m.q.i, plan = m.stage === "plan" || m.stage === "load"; return <g key={m.s.id} className="td-yol" data-on={on === m.s.id || undefined} data-plan={plan || undefined}>{(moves(m) || (m.stage === "wait" && m.stop < 1)) && <path d={line([...m.way.p.slice(0, i + 1), q])} className="td-gecti" />}{(moves(m) || plan || (m.stage === "wait" && m.stop < 1)) && <path d={line(plan ? m.way.p : [q, ...m.way.p.slice(i + 1)])} className="td-kalan" />}{["wait", "berth"].includes(m.stage) && m.stop === 1 && on === m.s.id && <path d={line(m.way.p)} className="td-gecti" />}</g> })}
          {labels.dots.map((p) => <g key={p.name} className="td-liman"><circle cx={p.x} cy={p.y} r="3" />{p.text && <text x={p.text.x} y={p.y + 3.5} textAnchor={p.text.anchor}>{p.name}</text>}</g>)}
          {marks.map((m) => { const big = Math.min(1, m.burnt / 400000); return (
            <g key={m.s.id} className="td-gemi" data-stage={m.stage} data-dar={m.tight || undefined} data-on={on === m.s.id || undefined} transform={`translate(${m.x.toFixed(1)} ${m.y.toFixed(1)})`} role="button" tabIndex={0} aria-label={`${m.s.label}, ${state(m)}`} onClick={() => { hideTip(); onOpen(m.s.id) }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(m.s.id) } }} onPointerEnter={(e) => e.pointerType !== "touch" && tell(e, m)} onPointerLeave={away}>
              <circle r="17" fill="transparent" />
              {m.over && <circle r={m.tight ? 11.500 : 15.500} className="td-halka" style={{ strokeWidth: 2 + big * 5 }} data-nabiz={!calm || undefined} />}
              {m.stage === "wait" && !m.over && <circle r={m.tight ? 11.500 : 15.500} className="td-halka" data-sakin="" />}
              <g transform={`rotate(${m.a.toFixed(1)})`}><Deck mode={m.s.mode} tone={cargoTone(m.s.cargo)} ghost={m.s.stage === "open"} /></g>
            </g>) })}
          {labels.ships.map(({ m, note, x, y, anchor, tie }) => <g key={m.s.id} className="td-ad" data-on={on === m.s.id || undefined}>{tie && <path d={`M${m.x + ((tie[0] - m.x) * 15) / Math.hypot(tie[0] - m.x, tie[1] - m.y)} ${m.y + ((tie[1] - m.y) * 15) / Math.hypot(tie[0] - m.x, tie[1] - m.y)}L${tie[0]} ${tie[1]}`} />}<text x={x} y={y} textAnchor={anchor}>{m.s.label}</text>{note && <text x={x} y={y + 13} textAnchor={anchor} data-para="">{note}</text>}</g>)}
        </svg>}
        <div className="td-bolge"><Pills label={tx("Bölge", "Region")} value={zone} onPick={(z) => moment.set((m) => ({ ...m, zone: z ?? "dunya" }))} items={Object.entries(names()).map(([id, label]) => ({ id, label, n: id === "dunya" ? undefined : inZone(id) })).filter((z) => z.id === "dunya" || z.n || z.id === zone)} /></div>
      </div>
      <footer className="td-kol" data-light="gun">
        <Button size="sm" kind="soft" icon={play ? PauseIcon : PlayIcon} tip={play ? tx("Durdur", "Pause") : tx("Günleri oynat", "Play the days")} aria-label={play ? tx("Durdur", "Pause") : tx("Günleri oynat", "Play the days")} onClick={() => { if (!play && (at ?? 0) >= to) moment.set((m) => ({ ...m, at: null })); setPlay((p) => !p) }} />
        <span className="td-surgu"><Slider label={tx("Gün", "Day")} min={from} max={to} step={HOUR * 12} value={at ?? w.now} mark={w.now} origin={w.now} format={fmtDayLong} onChange={(t) => { setPlay(false); moment.set((m) => ({ ...m, at: Math.abs(t - w.now) < 9 * HOUR ? null : t })) }} /></span>
        <b className="td-tarih">{at == null ? tx("Bugün", "Today") : fmtDayLong(at)}</b>
        <span className="td-yanan">{at == null ? tx("bugüne dek yanan", "burnt so far") : tx("o güne dek yanan", "burnt by then")} <b>{usd(burn)}</b></span>
        {at != null && <Button size="sm" kind="ghost" onClick={() => { setPlay(false); moment.set((m) => ({ ...m, at: null })) }}>{tx("Bugüne dön", "Back to today")}</Button>}
        {!phone && at == null && <Key items={[[tx("Gittiği yol", "Covered"), "", "var(--td-sea)"], [tx("Kalan yol", "To go"), "kesik", "var(--td-sea)"], [tx("Para yakıyor", "Burning money"), "nokta", "var(--td-burn)"]]} />}
      </footer>
    </div>
  )
}
export const countries = (s) => [countryOf(s.from), countryOf(s.to)]
