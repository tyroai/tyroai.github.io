// Ticaret haritası, iki bakış: 3B (masaya eğik bakan levha, kalın karalar, küçük taşıt modelleri: scene.js) ve düz (kâğıt harita). Yer, ad, tıklama ikisinde de
// burada hesaplanır; bakış (look.js) yalnız "düzlemdeki yer ekranda nerede" sorusunu cevaplar. Çizgi yükün yolu, gövde taşıtın bugünkü yeri, halka bekleyişin yaktığı para. Adı ve parası yalnız seni isteyenlerde yazar; gerisi küçük işaret, adı üstüne gelince.
// Alttaki gün kolu sürüklenince bütün filo o güne yürür.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import PauseIcon from "@hugeicons/core-free-icons/PauseIcon"
import PlayIcon from "@hugeicons/core-free-icons/PlayIcon"
import { Button, hideTip, lightTarget, money, Segmented, showTip, Slider, tipBox, usePhone, useSize, useSpring } from "@tyro/ui"
import { Key } from "@tyro/ui/look.jsx"
import { useTheme } from "@/hooks/useTheme"
import { useWatch } from "../state/model.js"
import { moment, view } from "../state/view.js"
import { DAY, fmtDay, fmtDayLong, fmtTons, HOUR } from "../state/time.js"
import { tx, word } from "../state/words.js"
import { cargoTone } from "../lens/Hull.jsx"
import { Deck } from "../marks.jsx"
import { modeOf, sails } from "../state/modes.js"
import { along, boxOf, COAST, portAt, spot, stopOf, wayOf, zoneOf } from "./geo.js"
import { over, tilted, WORLD } from "./look.js"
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
    const q = ring.map(([x, y]) => { const e = v.pt(x, y); return [e.x, e.y] }), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = mid(q[q.length - 1], q[0])
    path.moveTo(s[0], s[1]); q.forEach((p, i) => { const m = mid(p, q[(i + 1) % q.length]); path.quadraticCurveTo(p[0], p[1], m[0], m[1]) }); path.closePath()
  }
  c.strokeStyle = tone.grid; c.lineWidth = 1
  for (let lon = -120; lon <= 160; lon += 20) { const x = Math.round(v.pt(lon, 0).x) + 0.5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke() }
  for (let y = -80; y <= 60; y += 20) { const q = Math.round(v.pt(0, y).y) + 0.5; c.beginPath(); c.moveTo(0, q); c.lineTo(w, q); c.stroke() }
  c.lineJoin = "round"; const z = Math.sqrt(v.k / 3.2)
  for (const [width, t] of [[24 * z, tone.s1], [14 * z, tone.s2], [6 * z, tone.s3]]) { c.lineWidth = width; c.strokeStyle = t; c.stroke(path) }
  c.fillStyle = tone.land; c.fill(path); c.lineWidth = 1.1; c.strokeStyle = tone.coast; c.stroke(path)
}

// 3B sahne ayrı paket: sayfa onu beklemez, inince belirir. Açamayan tarayıcıda harita düz kalır
let SOLID = null, LAND = null
const loadScene = () => (SOLID ??= Promise.all([import("./scene.js"), import("./land3d.js")]).then(([s, l]) => { LAND = l; return s.SeaScene }))
const can3d = () => { try { return Boolean(document.createElement("canvas").getContext("webgl2")) } catch { return false } }
const TONES = { deep: "--td-deep", grid: "--td-grid", s1: "--td-s1", s2: "--td-s2", s3: "--td-s3", shade: "--td-shade", land: "--td-land", cliff: "--td-cliff", snow: "--td-snow", coast: "--td-coast", body: "--td-body", deck: "--td-deck", mark: "--td-sea", paper: "--td-paper", keel: "--td-keel" }
const LIFT = 24 // uçağın seyir yüksekliği (px)
/** Havadaki yük yükselir, düz gider, alçalır */
const climb = (f) => Math.min(1, Math.sin(Math.PI * Math.min(1, Math.max(0, f))) * 1.7)

// Limanda duran gemi suda durur: limanın çevresinde karaya değmeyen ilk yön (yakınlığa göre bir kez hesaplanır)
const BERTH = new Map()
function berth(at, v, far) {
  const key = `${at}|${v.k.toFixed(1)}|${far}`
  if (!BERTH.has(key)) { const [x, y] = portAt(at), d = far / v.k; BERTH.set(key, [0.15, 0.3, 0.45, 0, 0.55, 0.85, 0.7, 1].map((t) => [Math.cos(t * TAU) * d, Math.sin(t * TAU) * d * 1.2]).find(([a, b]) => !LAND.onLand(x + a, y + b) && !LAND.onLand(x + a * 0.5, y + b * 0.5)) ?? null) }
  return BERTH.get(key)
}

/** Seni isteyenler: önce bugün yakan, sonra riskteki para, sonra aciliyet. Yazılan ad sayısı dünyada az, bölgeye yaklaşınca çok */
const wants = (ships) => ships.filter((s) => s.stage !== "done" && (s.risk.total > 0 || (s.needs.length > 0 && !s.handled))).sort((a, b) => (b.risk.perDay > 0) - (a.risk.perDay > 0) || b.risk.total - a.risk.total || (b.needs[0]?.rank ?? 0) - (a.needs[0]?.rank ?? 0))
let pen = null
/** Etiketin eni: çizmeden ölçülür */
const wide = (t, font) => { pen ??= document.createElement("canvas").getContext("2d"); pen.font = font; return pen.measureText(t).width }

/** Üst üste binen işaretler birbirini iter; yoldaki taşıt yerinden az oynar. flat: eğik bakışta gövde alçak durur, alt alta daha sık dizilir */
function part(list, flat = 1) {
  for (let n = 0; n < 36; n++) {
    let calm = true
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j], need = a.r + b.r + 2; let dx = b.x - a.x, dy = (b.y - a.y) * flat, d = Math.hypot(dx, dy)
      if (d >= need) continue
      if (d < 0.01) { dx = Math.cos(i * 2.4 + j); dy = Math.sin(i * 2.4 + j); d = 1 }
      calm = false
      const push = (need - d) / d / 2, wa = a.go ? 0.3 : 1, wb = b.go ? 0.3 : 1, k = 2 / (wa + wb)
      a.x -= dx * push * wa * k; a.y -= (dy * push * wa * k) / flat; b.x += dx * push * wb * k; b.y += (dy * push * wb * k) / flat
    }
    if (calm) break
  }
}

/** ships: çizilecek gemiler · open: açık gemi · onOpen(id) · onPlace(yer): limandaki bütün sevkiyatlar */
export function SeaMap({ ships, open, onOpen, onPlace }) {
  const w = useWatch(), phone = usePhone(), { theme } = useTheme(), [ref, { w: W, h: H }] = useSize(), cv = useRef(null), rects = useRef({})
  const at = moment.use((m) => m.at), asked = moment.use((m) => m.zone), hover = moment.use((m) => m.hover), [play, setPlay] = useState(false)
  // Hepsi tek bölgedeyse (yalnız tırlar gibi) harita oraya yaklaşır
  const home = useMemo(() => zoneOf(ships.map((s) => wayOf(s.from, s.to, s.mode))), [ships]), zone = asked ?? home, near = zone !== "dunya", small = phone && !near ? 0.7 : 1
  const flatten = view.use((m) => m.flat), [fail, setFail] = useState(() => !can3d()), solid = !flatten && !fail, [ready, setReady] = useState(false), scene = useRef(null), gl = useRef(null)
  const b = solid && !near && !phone ? WORLD : boxOf(zone), [x0, y0, x1, y1] = useSpring(b, { stiffness: 120, damping: 24 }), v = useMemo(() => (solid ? tilted : over)([x0, y0, x1, y1], W || 1, H || 1), [x0, y0, x1, y1, W, H, solid])
  const land = solid && ready ? 7 / v.k : 0, high = (m, f) => (m.s.mode === "air" ? (climb(f) * LIFT) / v.k : 0) // karanın ve uçağın yüksekliği, harita biriminde
  const from = w.today - 14 * DAY, to = w.today + 42 * DAY
  /** Adı yazılacaklar, sırasıyla. Az sevkiyat varsa ya da bölgeye yaklaşıldıysa ötekiler de yer buldukça yazılır */
  const lead = useMemo(() => wants(ships).slice(0, phone ? 4 : 7).map((s) => s.id), [ships, phone]), all = near || ships.length < 9

  useLayoutEffect(() => {
    if (!W || !H || solid) return
    const css = getComputedStyle(ref.current), g = (n) => css.getPropertyValue(n).trim()
    paint(cv.current, { w: W, h: H, v, tone: { grid: g("--td-grid"), s1: g("--td-s1"), s2: g("--td-s2"), s3: g("--td-s3"), land: g("--td-land"), coast: g("--td-coast") } })
  }, [W, H, v, theme, solid]) // eslint-disable-line

  // Sahne: ilk 3B bakışta iner, düz bakışa dönünce kapanır
  useEffect(() => {
    if (!solid) return undefined
    let gone = false
    loadScene().then((Scene) => { if (gone) return; scene.current = new Scene(gl.current); setReady(true) }).catch(() => setFail(true))
    const lost = (e) => { e.preventDefault(); setFail(true) }, el = gl.current
    el.addEventListener("webglcontextlost", lost)
    return () => { gone = true; el.removeEventListener("webglcontextlost", lost); scene.current?.close(); scene.current = null; setReady(false) }
  }, [solid])
  useLayoutEffect(() => {
    if (!ready || !scene.current) return
    const css = getComputedStyle(ref.current)
    scene.current.theme(Object.fromEntries(Object.entries(TONES).map(([k, n]) => [k, css.getPropertyValue(n).trim()])), theme === "dark" || document.documentElement.classList.contains("dark"))
  }, [ready, theme]) // eslint-disable-line

  // Oynat: günde bir adım, sonda durur
  useEffect(() => {
    if (!play) return undefined
    let id, last = performance.now()
    const step = (n) => { const dt = Math.min(60, n - last); last = n; let end = false; moment.set((m) => { const t = (m.at ?? w.now) + dt / 1000 * 2.4 * DAY; end = t >= to; return { ...m, at: Math.min(to, t) } }); if (end) setPlay(false); else id = requestAnimationFrame(step) }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [play]) // eslint-disable-line
  useEffect(() => () => { hideTip(); moment.set((m) => ({ ...m, hover: null })) }, [])

  // Her gemi: yolu, yeri; aynı yerdekiler yan yana durur
  const marks = useMemo(() => {
    const deep = solid && ready // karası ve denizi olan sahne
    const list = ships.map((s) => {
      const way = wayOf(s.from, s.to, s.mode), stop = stopOf(way, s), p = spot(s, at, w.now, stop)
      if (!p) return null
      const q = along(way, p.f), m = { s, ...p, stop, way, q, lead: lead.includes(s.id) }, go = moves(m), big = m.lead || m.over, road = s.mode === "truck" || s.mode === "rail", wet = s.mode === "ship" || s.mode === "box"
      const r = solid ? (big ? (near && !phone ? 25 : 18) : near && !phone ? 17 : near ? 12 : 10) * small : (big ? 17 : near ? 13 : 9) * small, slip = deep && wet && !go ? berth(p.f > 0 ? s.at : s.from, v, r * 1.5) : null, x = q.x + (slip?.[0] ?? 0), y = q.y + (slip?.[1] ?? 0)
      const base = deep && (road || LAND.onLand(x, y)) ? land : 0, up = go ? high(m, p.f) : 0, e = v.pt(x, y, base + up), off = go || slip ? 0 : small
      return { ...m, go, big, base, up, r, a: go ? q.a : slip ? -14 : -24, px: e.x, py: e.y, x: e.x + (big ? 13 : 7) * off, y: e.y + (big ? 7 : 4) * off }
    }).filter(Boolean)
    part(list, solid ? 1.7 : 1)
    return list.sort((a, c) => a.lead - c.lead) // adı yazılanlar üstte: üst üste gelince onlara basılır
  }, [ships, at, w.now, v, lead, near, small, solid, ready])

  // Adlar: önce seni isteyenler; birbirine ve işaretlere değmeyen ilk yere yazılır. Yakın yer doluysa uzağa, ince bir çizgiyle
  const labels = useMemo(() => {
    const face = ref.current ? getComputedStyle(ref.current).fontFamily : "sans-serif", taken = [[W - 124, 0, W, 48], ...marks.map((m) => [m.x - m.r, m.y - m.r + 3, m.x + m.r, m.y + m.r - 3])], out = [], hit = (r) => r[0] < 6 || r[2] > W - 6 || r[1] < 6 || r[3] > H - 6 || taken.some((t) => r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1])
    const rank = (m) => (lead.includes(m.s.id) ? 100 - lead.indexOf(m.s.id) : m.s.needs.length ? 2 : 1)
    for (const m of marks.filter((m) => m.x > 0 && m.x < W && m.y > 0 && m.y < H && (m.lead || all)).sort((a, c) => rank(c) - rank(a))) {
      // Bugün riskteki para (listedekiyle aynı); gün değişince o güne dek yanan
      const note = at == null ? (m.s.risk.total > 0 ? usd(m.s.risk.total) : "") : m.burnt > 500 ? tx(`${usd(m.burnt)} yandı`, `${usd(m.burnt)} burnt`) : "", nw = wide(m.s.label, `560 12.5px ${face}`), tw = Math.ceil(nw + (note ? 7 + wide(note, `560 12.5px ${face}`) + 4 : 0)) + 18, th = 25, r = m.r + 3
      const close = [[m.x + r, m.y - th / 2], [m.x - tw / 2, m.y - r - th], [m.x - tw / 2, m.y + r], [m.x - r - tw, m.y - th / 2], ...[m.y + r, m.y - r - th].flatMap((y) => [[m.x + m.r - tw, y], [m.x - m.r, y]])], far = m.lead ? [34, 52, 74, 100, 130].flatMap((d) => [0.5, 1.5, 0.25, 0.75, 1.25, 1.75, 0, 1, 0.375, 0.625, 1.375, 1.625].map((k) => { const c = Math.cos(k * Math.PI), q = Math.sin(k * Math.PI), cx = m.x + c * d * 1.2, cy = m.y + q * d; return [c > 0.1 ? cx : c < -0.1 ? cx - tw : cx - tw / 2, cy - th / 2, [cx, c > -0.1 && c < 0.1 ? cy - (q * th) / 2 : cy]] })) : []
      const spotAt = [...close, ...far].find(([x, y]) => !hit([x, y, x + tw, y + th]))
      if (!spotAt) continue
      const [x, y, tie] = spotAt; taken.push([x - 3, y - 3, x + tw + 3, y + th + 3]); out.push({ m, note, x, y, tw, th, tie, nx: x + 9 + nw + 7 })
    }
    // Limanlar: dünyada yalnız nokta (adı ipucunda), yaklaşınca yer buldukça ad
    const ports = new Map(); for (const m of marks) for (const p of new Set([m.s.to, m.s.from, m.s.at])) ports.set(p, (ports.get(p) ?? 0) + 1)
    const dots = [...ports].sort((a, c) => c[1] - a[1]).map(([name, n]) => { const g = portAt(name), base = land && LAND.onLand(g[0], g[1]) ? land : 0, { x, y } = v.pt(g[0], g[1], base), tw = near ? wide(name, `450 12px ${face}`) : 0, side = near && [[x + 8, "start"], [x - 8 - tw, "end"]].find(([l]) => !hit([l, y - 7, l + tw, y + 7])); if (side) taken.push([side[0], y - 7, side[0] + tw, y + 7]); return { name, n, x, y, g, base, text: side && { x: side[1] === "start" ? side[0] : side[0] + tw, anchor: side[1] } } })
    return { ships: out, dots }
  }, [marks, W, H, v, lead, all, near, at])

  // Sahneye ver: itilen işaretin yeri ekrandan levhaya geri çevrilir
  useLayoutEffect(() => {
    if (!solid || !ready || !scene.current || !W || !H) return
    const css = getComputedStyle(ref.current), g = (n) => css.getPropertyValue(n).trim(), sea = g("--td-sea"), plan = g("--td-plan"), burn = g("--td-burn"), wait = g("--td-wait"), now = hover ?? open
    const cars = marks.map((m) => { const [x, y] = v.ground(m.x, m.y, m.base + m.up); return { id: m.s.id, mode: m.s.mode, load: cargoTone(m.s.cargo), ghost: m.s.stage === "open", x, y, z: m.base + m.up, base: m.base, turn: m.a, px: m.r * 2.3, on: now === m.s.id } })
    const ways = marks.flatMap((m) => {
      const on = now === m.s.id, idle = m.stage === "plan" || m.stage === "load", mid = m.stage === "wait" && m.stop < 1, there = ["wait", "berth"].includes(m.stage) && m.stop === 1
      if (!(m.go || mid || (idle && (near || on)) || (there && on))) return []
      const road = m.s.mode === "truck" || m.s.mode === "rail", N = m.s.mode === "air" ? 28 : 0, z = (f) => (road ? land : 0) + high(m, f)
      // Gidilen ve kalan pay: yolun kırıkları, tam taşıtın yerinde bölünür; uçağınki yay çizer
      const piece = (a, c, n = Math.max(1, Math.round(N * (c - a)))) => (N ? Array.from({ length: n + 1 }, (_, i) => a + ((c - a) * i) / n) : [a, ...m.way.len.map((l) => l / m.way.all).filter((f) => f > a && f < c), c]).map((f) => { const q = along(m.way, f); return [q.x, z(f), q.y] })
      const f = idle ? 0 : there ? 1 : m.f
      return [{ id: m.s.id, tone: idle ? plan : sea, wide: on ? 3.2 : idle ? 1.5 : 2, fade: now && !on ? 0.2 : 1, done: f > 0 ? piece(0, f) : null, left: f < 1 ? piece(f, 1) : null }]
    })
    // Kalabalıkta itilen taşıt gerçek yerine ince bir çizgiyle bağlı kalır
    for (const m of marks) { const c = cars.find((x) => x.id === m.s.id), far = Math.hypot(m.x - m.px, m.y - m.py); if (far > m.r * 1.7) ways.push({ id: `${m.s.id}~`, tone: g("--td-load"), wide: 1.1, fade: now && now !== m.s.id ? 0.15 : 0.55, done: [[c.x, m.base + 0.02, c.y], (([x, y]) => [x, m.base + 0.02, y])(v.ground(m.px, m.py, m.base))] }) }
    const rings = marks.filter((m) => m.stage === "wait" || m.over).map((m) => { const c = cars.find((x) => x.id === m.s.id); return { id: m.s.id, x: c.x, y: c.y, z: m.base + 0.02, r: m.r * 1.42, tone: m.over ? burn : wait, wide: m.over ? 2.2 + Math.min(1, m.burnt / 400000) * 3.2 : 2, dash: !m.over, fade: now && now !== m.s.id ? 0.4 : 1 } })
    scene.current.draw(v, W, H, { cars, ways, rings, ports: labels.dots.map((p) => ({ id: p.name, x: p.g[0], y: p.g[1], z: p.base, r: near ? 4.4 : 3.3 })) })
  }, [marks, labels, v, W, H, ready, theme, hover, open]) // eslint-disable-line

  for (const m of marks) rects.current[m.s.id] = m
  useEffect(() => { const off = ships.map((s) => lightTarget(`ship:${s.id}`, () => { const m = rects.current[s.id], r = ref.current?.getBoundingClientRect(); return m && r?.width ? { left: r.left + m.x - 24, top: r.top + m.y - 20, width: 48, height: 40 } : null })); return () => off.forEach((f) => f()) }, [ships]) // eslint-disable-line

  const on = hover ?? open, line = (pts) => { const q = pts.map(([x, y]) => { const p = v.pt(x, y); return [p.x, p.y] }), f = (n) => n.toFixed(1); return q.length < 3 ? q.map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(y)}`).join("") : `M${f(q[0][0])} ${f(q[0][1])}${q.slice(1, -1).map(([x, y], i) => { const n = q[i + 2], e = i + 2 === q.length - 1; return `Q${f(x)} ${f(y)} ${f(e ? n[0] : (x + n[0]) / 2)} ${f(e ? n[1] : (y + n[1]) / 2)}` }).join("")}` }
  const tell = (e, m) => { moment.set((z) => ({ ...z, hover: m.s.id })); const r = e.currentTarget.getBoundingClientRect(); showTip(r.left + r.width / 2, r.top - 6, tipBox(m.s.label, [[state(m), ""], [`${m.s.from} → ${m.s.to}`, ""], [word(m.s.cargo), fmtTons(m.s.tons)], ...(m.stage === "sea" ? [[m.s.at === m.s.to ? tx("Varış", "Arrives") : m.s.at, fmtDay(m.s.notice)]] : []), ...(m.s.risk.total > 0 ? [[tx("Riskte", "At risk"), usd(m.s.risk.total), "var(--ty-bad)"]] : []), ...(m.burnt > 500 ? [[at == null ? tx("Bugüne dek yanan", "Burnt so far") : tx("O güne dek yanan", "Burnt by then"), usd(m.burnt)]] : [])])) }
  const away = () => { hideTip(); moment.set((z) => ({ ...z, hover: null })) }, show = (id) => { hideTip(); onOpen(id) }
  const burn = marks.reduce((a, m) => a + m.burnt, 0), inZone = (z) => { const [a, t, c, d] = boxOf(z); return marks.filter((m) => m.q.x >= a && m.q.x <= c && m.q.y >= t && m.q.y <= d).length }, now = () => { setPlay(false); moment.set((m) => ({ ...m, at: null })) }
  return (
    <div className="td-harita">
      <div className="td-su" ref={ref} data-uzak={on ? "" : undefined} data-3b={solid || undefined}>
        {solid ? <canvas ref={gl} key="3b" className="td-3b" data-hazir={ready || undefined} aria-hidden="true" /> : <canvas ref={cv} key="duz" aria-hidden="true" />}
        {W > 0 && H > 0 && (ready || !solid) && <svg width={W} height={H} role="group" aria-label={tx("Sevkiyatların haritası", "Map of the shipments")}>
          {!solid && marks.map((m) => { const q = [m.q.x, m.q.y], i = m.q.i, plan = m.stage === "plan" || m.stage === "load"; return <g key={m.s.id} className="td-yol" data-on={on === m.s.id || undefined} data-plan={plan || undefined}>{(m.go || (m.stage === "wait" && m.stop < 1)) && <path d={line([...m.way.p.slice(0, i + 1), q])} className="td-gecti" />}{(m.go || (plan && (near || on === m.s.id)) || (m.stage === "wait" && m.stop < 1)) && <path d={line(plan ? m.way.p : [q, ...m.way.p.slice(i + 1)])} className="td-kalan" />}{["wait", "berth"].includes(m.stage) && m.stop === 1 && on === m.s.id && <path d={line(m.way.p)} className="td-gecti" />}</g> })}
          {labels.dots.map((p) => <g key={p.name} className="td-liman" data-tip={tx(`${p.name}, ${p.n} sevkiyat`, `${p.name}, ${p.n} ${p.n === 1 ? "shipment" : "shipments"}`)} onClick={() => { hideTip(); onPlace(p.name) }}><circle cx={p.x} cy={p.y} r="11" fill="transparent" stroke="none" />{!solid && <circle cx={p.x} cy={p.y} r={near ? 3 : 2.4} />}{p.text && <text x={p.text.x} y={p.y + 4} textAnchor={p.text.anchor}>{p.name}</text>}</g>)}
          {marks.map((m) => (
            <g key={m.s.id} className="td-gemi" data-stage={m.stage} data-dar={(!m.big && !near) || undefined} data-on={on === m.s.id || undefined} transform={`translate(${m.x.toFixed(1)} ${m.y.toFixed(1)})`} role="button" tabIndex={0} aria-label={`${m.s.label}, ${state(m)}`} onClick={() => show(m.s.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(m.s.id) } }} onPointerEnter={(e) => e.pointerType !== "touch" && tell(e, m)} onPointerLeave={away}>
              <circle r={phone ? 20 : Math.max(16, m.r)} fill="transparent" />
              {!solid && m.over && <circle r={14.5 * small} className="td-halka" style={{ strokeWidth: 2 + Math.min(1, m.burnt / 400000) * 3.5 }} />}
              {!solid && m.stage === "wait" && !m.over && <circle r={(m.big ? 14.5 : 9) * small} className="td-halka" data-sakin="" />}
              {!solid && <g transform={`rotate(${m.a.toFixed(1)}) scale(${small})`}><Deck mode={m.s.mode} tone={cargoTone(m.s.cargo)} ghost={m.s.stage === "open"} /></g>}
            </g>))}
          {labels.ships.map(({ m, note, x, y, tw, th, tie, nx }) => <g key={m.s.id} className="td-ad" data-on={on === m.s.id || undefined} onClick={() => show(m.s.id)} onPointerEnter={(e) => e.pointerType !== "touch" && moment.set((z) => ({ ...z, hover: m.s.id }))} onPointerLeave={away}>{tie && <path d={`M${m.x + ((tie[0] - m.x) * m.r) / Math.hypot(tie[0] - m.x, tie[1] - m.y)} ${m.y + ((tie[1] - m.y) * m.r) / Math.hypot(tie[0] - m.x, tie[1] - m.y)}L${tie[0]} ${tie[1]}`} />}<rect x={x} y={y} width={tw} height={th} rx={th / 2} /><text x={x + 9} y={y + 16.800}>{m.s.label}</text>{note && <text x={nx} y={y + 16.800} data-para="">{note}</text>}</g>)}
        </svg>}
        {!fail && <span className="td-bakis"><Segmented size="sm" label={tx("Bakış", "View")} value={flatten ? "duz" : "3b"} onChange={(x) => view.set((m) => ({ ...m, flat: x === "duz" }))} options={[{ id: "3b", label: "3D", tip: tx("Eğik bakış", "Tilted view") }, { id: "duz", label: tx("Düz", "Flat"), tip: tx("Kuşbakışı", "From above") }]} /></span>}
      </div>
      <footer className="td-kol">
        <Segmented label={tx("Bölge", "Region")} value={zone} onChange={(z) => moment.set((m) => ({ ...m, zone: z }))} options={Object.entries(names()).map(([id, label]) => ({ id, label, n: id === "dunya" ? marks.length : inZone(id) })).filter((z) => z.n || z.id === "dunya" || z.id === zone).map(({ id, label, n }) => ({ id, label, tip: tx(`${n} sevkiyat`, `${n} ${n === 1 ? "shipment" : "shipments"}`) }))} />
        <span className="td-oynat" data-light="gun">
          <Button kind="soft" icon={play ? PauseIcon : PlayIcon} tip={play ? tx("Durdur", "Pause") : tx("Günleri oynat", "Play the days")} aria-label={play ? tx("Durdur", "Pause") : tx("Günleri oynat", "Play the days")} onClick={() => { if (!play && (at ?? 0) >= to) moment.set((m) => ({ ...m, at: null })); setPlay((p) => !p) }} />
          <span className="td-surgu"><Slider label={tx("Gün", "Day")} min={from} max={to} step={HOUR * 12} value={at ?? w.now} mark={w.now} origin={w.now} format={fmtDayLong} onChange={(t) => { setPlay(false); moment.set((m) => ({ ...m, at: Math.abs(t - w.now) < 9 * HOUR ? null : t })) }} /></span>
          <b className="td-tarih">{at == null ? tx("Bugün", "Today") : fmtDayLong(at)}</b>
        </span>
        {at == null ? <Key items={[[tx("Gittiği yol", "Covered"), "", "var(--td-sea)"], [tx("Kalan yol", "To go"), "kesik", "var(--td-sea)"], [tx("Para yakıyor", "Burning money"), "halka", "var(--td-burn)"]]} /> : <span className="td-yanan">{tx("o güne dek yanan", "burnt by then")} <b>{usd(burn)}</b><Button size="sm" kind="ghost" onClick={now}>{tx("Bugüne dön", "Back to today")}</Button></span>}
      </footer>
    </div>
  )
}
