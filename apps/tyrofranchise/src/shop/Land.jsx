// Kabartma ülke: boş iller delik, adaylar o deliğin üstünde asılı parça. Taşınırken büyüteç altında gerçek yer ve koruma alanı görünür.
import { forwardRef, memo, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react"
import { lightTarget, money, num, showTip, hideTip, tipBox, useSize, useTheme } from "@tyro/ui"
import { allDealers, B, bizPoints, fit, placeAt, plateAt, promised, PROTECT_KM, province, provinces, SHAPES, SPOTS, useSel } from "@/state/index.js"
import { fitTip, kmText } from "./fitness.js"
import { siteOf } from "./house.js"
import { Site } from "./Site.jsx"
import { PAD, paintPiece, paintUnder, piecesOf } from "./pieces.js"
import { paintGlow, paintLand, pathOf, project, rgb } from "./relief.js"

const DPR = () => Math.min(2, devicePixelRatio || 1), GLASS = 184, ZOOM = 640
const inks = (el) => { const c = getComputedStyle(el), v = (n) => c.getPropertyValue(n).trim(); return { hi: rgb(v("--by-warm")), core: rgb(v("--ty-light")), hot: rgb(v("--by-hot")), deep: rgb(v("--by-deep")), bad: v("--ty-bad"), ink: v("--ty-ink"), paper: v("--ty-paper"), ink3: v("--ty-ink-3") } }
/** Bir adayın her ilde alacağı uyum */
export const scoresOf = (c) => new Map(provinces().map((p) => [p.plate, fit(c, { plate: p.plate, lat: p.lat, lon: p.lon }).score]))

const noise = (a, b) => { const x = Math.sin(a * 157.31 + b * 311.7) * 43758.5453; return x - Math.floor(x) }
/** Büyütecin içi: ulaşılmamış işletmeler (sönük), müşteriler (yanık), il sınırı, komşu bayiler, yeri söz verilmiş adaylar (içi boş), 6 km'lik koruma alanı, bilinen yerler */
function paintGlass(g, lon, lat, dark, tone, f, id) {
  const d = DPR(), R = GLASS / 2, KX = Math.cos((39 * Math.PI) / 180), m = { x: (x) => R + (x - lon) * KX * ZOOM, y: (y) => R - (y - lat) * ZOOM }, span = R / ZOOM * 1.5
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, GLASS, GLASS); g.save(); g.beginPath(); g.arc(R, R, R, 0, 7); g.clip()
  g.fillStyle = dark ? "#0c0b11" : "#d9d7e2"; g.fillRect(0, 0, GLASS, GLASS)
  for (const s of SHAPES) {
    if (s.box[0] > lon + span || s.box[2] < lon - span || s.box[1] > lat + span || s.box[3] < lat - span) continue
    const p = pathOf(s, m), q = province(s.plate); g.fillStyle = q.empty ? (dark ? "#191820" : "#efeaf1") : dark ? "#2b2a34" : "#ffffff"; g.fill(p); g.strokeStyle = dark ? "rgba(255,255,255,.16)" : "rgba(24,20,44,.22)"; g.lineWidth = 1; g.stroke(p)
  }
  // Tohumlar: bu ilde henüz ulaşılmamış işletmeler; ne kadar sık, o kadar boş yer
  const here = province(plateAt(lon, lat)), cell = 0.017, dense = here ? Math.min(0.85, here.gap / 70) : 0
  g.strokeStyle = dark ? "rgba(255,255,255,.3)" : "rgba(40,34,60,.38)"; g.lineWidth = 1
  for (let i = Math.floor((lon - span) / cell); i < (lon + span) / cell && dense; i++) for (let j = Math.floor((lat - span) / cell); j < (lat + span) / cell; j++) { if (noise(i, j) > dense) continue; const a = m.x((i + 0.2 + noise(j, i) * 0.6) * cell), b = m.y((j + 0.2 + noise(i + 7, j) * 0.6) * cell); g.beginPath(); g.arc(a, b, 1.9, 0, 7); g.stroke() }
  const pts = bizPoints(); g.fillStyle = `rgba(${tone.core},.7)`
  for (let i = 0; i < B.n; i++) { if (Math.abs(pts.lon[i] - lon) > span || Math.abs(pts.lat[i] - lat) > span) continue; g.beginPath(); g.arc(m.x(pts.lon[i]), m.y(pts.lat[i]), 1.7, 0, 7); g.fill() }
  const ring = (PROTECT_KM / 111.2) * ZOOM
  for (const [n, , y, x] of SPOTS) { const a = m.x(x), b = m.y(y); if (Math.hypot(a - R, b - R) > R + 20) continue; g.strokeStyle = tone.ink3; g.lineWidth = 1; g.beginPath(); g.moveTo(a - 3, b); g.lineTo(a + 3, b); g.moveTo(a, b - 3); g.lineTo(a, b + 3); g.stroke(); if (n !== "Merkez") { g.fillStyle = tone.ink3; g.font = "500 10px Onest Variable, sans-serif"; g.textAlign = "center"; g.fillText(n, a, b + 14) } }
  for (const x of [...allDealers(), ...promised(id).map((c) => ({ id: c.id, name: c.name, lon: c.lon, lat: c.lat, hopeful: true }))]) {
    const a = m.x(x.lon), b = m.y(x.lat); if (Math.hypot(a - R, b - R) > R + ring) continue
    const hit = f?.clash?.id === x.id, q = g.createRadialGradient(a, b, 0, a, b, ring)
    q.addColorStop(0, `rgba(${tone.hi},${hit ? 0.9 : 0.55})`); q.addColorStop(1, `rgba(${tone.hi},${hit ? 0.3 : 0.06})`); g.fillStyle = q; g.beginPath(); g.arc(a, b, ring, 0, 7); g.fill()
    g.strokeStyle = hit ? tone.bad : `rgba(${tone.core},.55)`; g.lineWidth = hit ? 2 : 1; g.setLineDash(hit ? [] : [3, 3]); g.stroke(); g.setLineDash([])
    g.fillStyle = x.hopeful ? tone.paper : `rgb(${tone.core})`; g.beginPath(); g.arc(a, b, 3.4, 0, 7); g.fill(); if (x.hopeful) { g.strokeStyle = `rgb(${tone.core})`; g.lineWidth = 1.5; g.stroke() } g.fillStyle = tone.ink; g.font = "560 11px Onest Variable, sans-serif"; g.textAlign = "center"; g.fillText(x.name, a, b - 8)
  }
  if (here) { g.setLineDash([2, 4]); g.strokeStyle = f?.clash ? tone.bad : tone.ink; g.globalAlpha = 0.5; g.lineWidth = 1; g.beginPath(); g.arc(R, R, ring, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; g.fillStyle = tone.ink; g.beginPath(); g.ellipse(R, R, 4.5, 2, 0, 0, 7); g.fill() }
  g.restore()
}

/** Havada duran parça: kendi tuvali ve üstündeki şantiyeler birlikte kalkar */
const Piece = memo(function Piece({ q, n, theme, mini, active, onGrab, onOpen }) {
  const ref = useRef(null); useEffect(() => { paintPiece(ref.current, q, theme, inks(ref.current), DPR()) }, [q, theme])
  return (
    <div className="by-piece" data-pad={q.pad || undefined} style={{ left: q.box[0] - PAD, top: q.box[1] - PAD, "--lx": `${q.lift[0].toFixed(1)}px`, "--ly": `${q.lift[1].toFixed(1)}px`, animationDelay: `${n * 28}ms` }}>
      <canvas ref={ref} aria-hidden="true" />
      {q.list.map(({ c, x, y }) => { const s = siteOf(c); return <button key={c.id} type="button" tabIndex={-1} className="by-pin" data-cand={c.id} data-on={active === c.id || undefined} aria-label={`${c.name}, ${c.city}`} style={{ left: x - q.box[0] + PAD, top: y - q.box[1] + PAD, width: (s.w + 19) * mini }} onPointerDown={(e) => onGrab(e, c)} onClick={(e) => e.detail === 0 && onOpen(c.id)} data-tip={fitTip(c)}><Site house={s} sign={false} /></button> })}
    </div>
  )
})
export const Land = forwardRef(function Land({ list, il, onIl, onGrab, onOpen, active, top = 0, birth }, api) {
  useEffect(() => hideTip, []) // sayfa değişirse ipucu ortada kalmasın
  const rows = useSel(provinces), shops = useSel(allDealers), [box, { w, h }] = useSize(), [theme] = useTheme()
  const base = useRef(null), under = useRef(null), glow = useRef(null), glass = useRef(null), lens = useRef(null), score = useRef(null), paths = useRef(null), tone = useRef(null), held = useRef(null), [hot, setHot] = useState(null)
  const m = useMemo(() => (w && h ? project(w, h, { pad: w < 500 ? 6 : 26, top }) : null), [w, h, top]), mini = m ? Math.max(0.4, Math.min(0.86, m.k / 96)) : 0.5
  const pieces = useMemo(() => (m ? piecesOf(list, rows, m) : []), [m, rows, list])
  useEffect(() => {
    if (!m) return
    const d = DPR(); for (const c of [base.current, under.current, glow.current]) { c.width = Math.round(w * d); c.height = Math.round(h * d) }
    tone.current = inks(base.current); paths.current = paintLand(base.current.getContext("2d"), m, rows, shops, theme, tone.current, d)
  }, [m, rows, shops, theme]) // eslint-disable-line
  useEffect(() => { if (m) paintUnder(under.current.getContext("2d"), w, h, pieces, theme, inks(under.current), DPR()) }, [pieces, theme, m]) // eslint-disable-line
  const shine = (map, on) => { const g = glow.current; if (!g || !paths.current) return; if (map) paintGlow(g.getContext("2d"), m, paths.current, map, tone.current, DPR(), theme); g.style.opacity = on ? 1 : 0 }
  // Seçili il: oyuk aydınlanır
  useEffect(() => { if (m && !held.current) shine(il ? new Map([[il, 0.9]]) : null, !!il) }, [il, m, theme, rows]) // eslint-disable-line
  const local = (x, y) => { const r = box.current.getBoundingClientRect(); return [x - r.left, y - r.top] }
  useImperativeHandle(api, () => ({
    begin(c) {
      hideTip(); held.current = c; const s = scoresOf(c), top3 = [...s.values()].sort((a, b) => b - a)[2]
      shine(new Map([...s].filter(([p, v]) => v >= 45 && province(p).empty).map(([p, v]) => [p, v >= top3 ? 1 : ((v - 40) / 60) * 0.55])), true)
    },
    move(x, y) {
      const [a, b] = local(x, y), inside = a > 0 && b > 0 && a < w && b < h, lon = m.lon(a), lat = m.lat(b), place = inside ? placeAt(lon, lat) : null, f = place ? fit(held.current, place) : null, el = lens.current
      el.dataset.on = inside ? "1" : ""; el.dataset.bad = f?.clash ? "1" : ""; el.style.transform = `translate3d(${a - GLASS / 2}px, ${b - GLASS / 2}px, 0)`
      if (inside) { paintGlass(glass.current.getContext("2d"), lon, lat, theme === "dark", tone.current, f, held.current.id); const b = score.current; b.textContent = f ? (f.clash ? kmText(f.clash.km) : f.score) : "–"; b.dataset.v = f && f.score >= 70 ? "hi" : ""; if (f && !f.clash) b.dataset.u = "uyum"; else delete b.dataset.u }
      return { place, fit: f }
    },
    end() { held.current = null; if (lens.current) lens.current.dataset.on = ""; shine(il ? new Map([[il, 0.9]]) : null, !!il) },
    at: (c) => { const r = box.current.getBoundingClientRect(); return [r.left + m.x(c.lon), r.top + m.y(c.lat)] },
  }), [m, il, theme, w, h]) // eslint-disable-line
  useEffect(() => lightTarget("aday-harita", () => { const r = box.current?.getBoundingClientRect(); return r && m && { left: r.left + m.x(26), top: r.top + m.y(42), width: m.x(44.6) - m.x(26), height: m.y(36) - m.y(42) } }), [m]) // eslint-disable-line
  const over = (e) => {
    if (e.pointerType === "touch" || held.current) return
    if (e.target !== e.currentTarget) { setHot(null); return } // şantiyenin kendi ipucu var
    const [a, b] = local(e.clientX, e.clientY), plate = m && plateAt(m.lon(a), m.lat(b)), p = plate && province(plate)
    if (plate !== hot) setHot(plate || null)
    if (p) showTip(e.clientX, e.clientY, tipBox(p.name, p.empty ? [["Boşluk", `${num(p.gap)} işletme`], ["Yıllık", money(p.worth)]] : [["Bayi", num(p.dealers.length)], ["Abonelik", num(p.live)], ["Boşluk", `${num(p.gap)} işletme`]])); else hideTip()
  }
  const edge = hot ?? il
  return (
    <div ref={box} className="by-land" data-hot={hot ? "" : undefined} onPointerMove={over} onPointerLeave={() => { hideTip(); setHot(null) }} onClick={(e) => { if (e.target !== e.currentTarget) return; const [a, b] = local(e.clientX, e.clientY); onIl(plateAt(m.lon(a), m.lat(b))) }}>
      <canvas ref={base} /><canvas ref={under} className="by-under" /><canvas ref={glow} className="by-glow" />
      {m && edge && <svg className="by-outline"><path d={SHAPES.find((s) => s.plate === edge)?.polys.map(([r]) => `M${r.map(([x, y]) => `${m.x(x).toFixed(1)} ${m.y(y).toFixed(1)}`).join("L")}Z`).join("")} /></svg>}
      {m && pieces.map((q, n) => <Piece key={q.key} q={q} n={n} theme={theme} mini={mini} active={active} onGrab={onGrab} onOpen={onOpen} />)}
      {birth && m && <span key={birth.key} className="by-birth" style={{ left: m.x(birth.lon), top: m.y(birth.lat) }} />}
      <div ref={lens} className="by-glass" aria-hidden="true"><canvas ref={glass} width={GLASS * DPR()} height={GLASS * DPR()} /><b ref={score} /></div>
    </div>
  )
})
