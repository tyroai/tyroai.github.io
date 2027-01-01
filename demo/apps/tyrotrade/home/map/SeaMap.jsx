// Ticaret haritası. 3B (ilk): dağı, çölü, denizi olan 2,5B dünya, üstünde üç boyutlu taşıtlar (scene.js, world.js). Düz: kâğıt harita (paint.js). Yer, ad, tıklama ikisinde de
// burada hesaplanır, yalnız hareket bitince: kamera, sürükleme ve kayma sayfanın dışında yürür (live.js, hands.js). Halka bekleyişin yaktığı para, alttaki şerit karar bekleyenler.
// Bekleyene basınca kamera oraya iner: olay yeri (Event.jsx, place.js). Gün kolu sürüklenince bütün yükler o güne yürür.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import PauseIcon from "@hugeicons/core-free-icons/PauseIcon"
import EarthIcon from "@hugeicons/core-free-icons/EarthIcon"
import Home01Icon from "@hugeicons/core-free-icons/Home01Icon"
import MinusSignIcon from "@hugeicons/core-free-icons/MinusSignIcon"
import PlayIcon from "@hugeicons/core-free-icons/PlayIcon"
import PlusSignIcon from "@hugeicons/core-free-icons/PlusSignIcon"
import { Button, hideTip, Icon, lightTarget, money, Segmented, showTip, Slider, tipBox, useKeys, usePhone, useSize } from "@tyro/ui"
import { Key } from "@tyro/ui/look.jsx"
import { useTheme } from "@/hooks/useTheme"
import { useWatch } from "../state/model.js"
import { moment, view } from "../state/view.js"
import { DAY, fmtDay, fmtDayLong, fmtTons, HOUR } from "../state/time.js"
import { tx, word } from "../state/words.js"
import { cargoTone } from "../lens/Hull.jsx"
import { Deck } from "../marks.jsx"
import { modeOf, sails } from "../state/modes.js"
import { along, boxOf, portAt, spot, stopOf, wayOf, zoneOf } from "./geo.js"
import { useHands } from "./hands.js"
import { CLOSEST, LIFT, Live } from "./live.js"
import { frame, look, WORLD } from "./look.js"
import { paint } from "./paint.js"
import { EARTH, PAPER, vars } from "./styles.js"
import { coatOf } from "./coat.js"
import { Event } from "./Event.jsx"
import { Film, queueOf, stuck } from "./film.jsx"
import "./map.css"

const usd = (v) => money(v, "USD"), TAU = Math.PI * 2
const names = () => ({ dunya: tx("Dünya", "World"), avrupa: tx("Avrupa", "Europe"), asya: tx("Asya", "Asia"), afrika: tx("Afrika", "Africa"), amerika: tx("Amerika", "Americas") })
const state = (m) => { const W = modeOf(m.s); return { plan: tx("Yükleme bekliyor", "Waiting to load"), load: tx("Yüklüyor", "Loading"), sea: W.go, wait: m.over ? `${W.wait}, ${W.burning.toLocaleLowerCase(tx("tr", "en"))}` : W.wait, berth: W.out }[m.stage] }
/** Yolda mı: gemi dışında serbest kalan yük de yürür */
const moves = (m) => m.stage === "sea" || (m.stage === "berth" && !sails(m.s) && m.stop < 1)

// 3B sahne ayrı paket: sayfa onu beklemez, inince belirir. Açamayan tarayıcıda harita düz kalır
let SOLID = null, LAND = null // LAND: sahneyle inen kara bilgisi { dry, high, tall }
const loadScene = () => (SOLID ??= import("./scene.js").then((m) => (LAND = m)))
const can3d = () => { try { return Boolean(document.createElement("canvas").getContext("webgl2")) } catch { return false } }
const LONG = { ship: 1, box: 1.08, truck: 0.64, rail: 1.14, air: 0.88 } // taşıtların birbirine göre boyu
// Limanda duran gemi suda durur: limanın çevresinde karaya değmeyen ilk yön, ekranda sabit uzaklıkta (px)
const BERTH = new Map()
function berth(at, v, far) {
  const key = `${at}|${v.k.toFixed(1)}|${far}`
  if (!BERTH.has(key)) { const [x, y] = portAt(at); BERTH.set(key, [0.15, 0.3, 0.45, 0, 0.55, 0.85, 0.7, 1].map((t) => [Math.cos(t * TAU) * far, Math.sin(t * TAU) * far * 1.2]).find(([a, b]) => !LAND.dry(x + a / v.k, y + b / v.k) && !LAND.dry(x + (a * 0.5) / v.k, y + (b * 0.5) / v.k)) ?? null) }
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

/** ships: çizilecek gemiler · open: açık gemi · onOpen(id) · onPlace(yer): limandaki bütün sevkiyatlar · event: olay yeri açık sevkiyat · onEvent(id|null) */
export function SeaMap({ ships, open, onOpen, onPlace, event, onEvent }) {
  const w = useWatch(), phone = usePhone(), { theme } = useTheme(), [ref, { w: W, h: H }] = useSize(), cv = useRef(null)
  const at = moment.use((m) => m.at), asked = moment.use((m) => m.zone), hover = moment.use((m) => m.hover), [play, setPlay] = useState(false)
  // Hepsi tek bölgedeyse (yalnız tırlar gibi) harita oraya yaklaşır
  const home = useMemo(() => zoneOf(ships.map((s) => wayOf(s.from, s.to, s.mode))), [ships]), zone = asked ?? home, queue = useMemo(() => queueOf(ships).slice(0, 7), [ships])
  const [inside, setInside] = useState(event?.id ?? null), flatten = view.use((m) => m.flat), [fail, setFail] = useState(() => !can3d()), solid = (!flatten || Boolean(event ?? inside)) && !fail, [ready, setReady] = useState(false), scene = useRef(null), gl = useRef(null)
  const dark = theme === "dark", C = (solid ? EARTH : PAPER)[dark ? "dark" : "light"], strip = queue.length > 0 && !(phone && (event || inside)), foot = strip ? (phone ? 96 : 104) : 0
  // Olay yeri: kamera oraya yaklaşır, bulutun içinden iner (inside: ekranda olan); dönerken tersi
  const [cloud, setCloud] = useState(false), act = useRef(null), marksAt = useRef({}), scout = event ?? w.byId[inside]
  useEffect(() => {
    const to = event && !fail ? event.id : null
    if (fail && inside) setInside(null)
    if (!ready || to === inside) return undefined
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches, [a, b2] = still ? [0, 0] : to && !inside ? [300, 620] : [0, 300], go = [setTimeout(() => setCloud(!still), a), setTimeout(() => setInside(to), b2), setTimeout(() => setCloud(false), b2 + 90)]
    return () => { go.forEach(clearTimeout); setCloud(false) }
  }, [event?.id, ready, fail]) // eslint-disable-line
  // Kamera: sayfa yalnız durduğu yeri bilir (rest); free: kişi haritayı eline aldı, hazır bölgelerden birinde değil
  const cam = useRef(null), [rest, setRest] = useState(null), [free, setFree] = useState(false), sky = useRef(null), roads = useRef(null), here = useRef({}); cam.current ??= new Live({}); const L = cam.current
  here.current = { zone, free }
  L.onRest = (c) => { const { zone: z, free: f } = here.current; if (f && c.k <= L.home.k * 1.004) { setFree(false); moment.set((m) => ({ ...m, zone: "dunya" })) } setRest({ ...c, near: L.level(c.k) > 0.5 || (!f && z !== "dunya") }) }
  L.onVeil = () => sky.current?.setAttribute("data-ucus", "")
  const shot = (z) => frame(solid, solid && z === "dunya" && !phone ? WORLD : boxOf(z), W, H, { foot }), dive = (s) => { const [x, y] = portAt(s.at); return frame(solid, [x - 7, y - 4.4, x + 7, y + 4.4], W, H, { foot }) }
  useEffect(() => { L.gone = false; return () => L.close() }, []) // eslint-disable-line
  useLayoutEffect(() => {
    if (!W || !H) return
    const was = L.home?.k, all = shot("dunya"); L.size(W, H, all, solid)
    if (scout && solid) { L.before ??= shot(zone); L.snap(dive(scout)) } else L.snap(free && L.cam ? L.fence({ ...L.cam, k: L.cam.k * (all.k / was), oy: all.oy }) : shot(zone))
  }, [W, H, solid, foot, phone]) // eslint-disable-line
  const flown = useRef(zone)
  useEffect(() => { if (flown.current === zone || !L.cam || scout) { flown.current = zone; return } flown.current = zone; if (!free) L.to(shot(zone)) }, [zone]) // eslint-disable-line
  const go = (z) => { hideTip(); here.current = { zone: z ?? home, free: false }; flown.current = z ?? home; setFree(false); moment.set((m) => ({ ...m, zone: z })); L.to(shot(z ?? home)) }, grab = () => { hideTip(); if (!here.current.free) { here.current.free = true; setFree(true) } }, step = (f) => { grab(); L.to(L.fence(L.zoom(f)), 320) }
  useHands(ref, cam, { off: Boolean(event || inside), onGrab: grab, onHome: () => go(null) })
  // Olay yerine yaklaşır, dönünce kaldığı bakışa gelir
  useLayoutEffect(() => {
    L.turnOff = Boolean(inside)
    if (!ready || !L.cam) return
    if (event && !fail) { L.before ??= L.goal; L.mute = true; if (!inside) L.to(dive(event)) } else if (!inside && L.before) { const b = L.before; L.before = null; L.mute = false; L.to(L.fence(b), 760) }
  }, [event?.id, inside, ready, fail]) // eslint-disable-line
  const v = useMemo(() => (rest && W && H ? look(solid, rest, W, H) : null), [rest, W, H, solid]), near = Boolean(rest?.near), small = phone && !near ? 0.7 : 1
  const from = w.today - 14 * DAY, to = w.today + 42 * DAY
  /** Adı yazılacaklar, sırasıyla. Az sevkiyat varsa ya da bölgeye yaklaşıldıysa ötekiler de yer buldukça yazılır */
  const lead = useMemo(() => wants(ships).slice(0, phone ? 4 : 7).map((s) => s.id), [ships, phone]), all = near || ships.length < 9

  // Düz harita: kâğıt her karede yeniden ölçeklenir, yollar tek parça kayar
  useLayoutEffect(() => {
    L.paper = solid ? null : (q) => { if (!cv.current) return; paint(cv.current, { w: W, h: H, v: q, tone: C }); const o = q.pt(0, 0); roads.current?.setAttribute("transform", `matrix(${q.k} 0 0 ${q.k} ${o.x} ${o.y})`) }
    if (!solid) L.draw()
  }, [W, H, v, C, solid]) // eslint-disable-line

  // Sahne: ilk 3B bakışta iner, düz bakışa dönünce kapanır
  useEffect(() => {
    if (!solid) return undefined
    let gone = false
    loadScene().then(({ Stage }) => { if (gone) return; scene.current = new Stage(gl.current, { phone, ready: (bad) => !gone && (bad ? setFail(true) : setReady(true)) }); L.stage = scene.current; L.land = LAND; scene.current.world.again = () => L.draw(); scene.current.theme(dark) }).catch(() => setFail(true))
    const lost = (e) => { e.preventDefault(); setFail(true) }, el = gl.current
    el.addEventListener("webglcontextlost", lost)
    return () => { gone = true; el.removeEventListener("webglcontextlost", lost); scene.current?.close(); scene.current = L.stage = null; setReady(false) }
  }, [solid])
  useLayoutEffect(() => { if (ready) { scene.current?.theme(dark); L.draw() } }, [ready, dark]) // eslint-disable-line

  // Olay yerinin sahnesi: dekor türe göre, etiketler her karede yerine oturur
  const specOf = (s) => { const skin = (x) => ({ mode: x.mode, coat: coatOf(x), load: cargoTone(x.cargo) }); return { key: s.id, mode: s.mode, us: skin(s), n: s.units, why: s.hold?.kind, tint: s.at.length, others: (s.line?.ids ?? []).map((id) => w.byId[id]).filter((x) => x && x.id !== s.id).map((x) => ({ id: x.id, ...skin(x) })) } }
  const spot3 = !fail && inside && w.byId[inside]
  useLayoutEffect(() => {
    if (!ready || !scene.current) return
    if (!spot3) { act.current = scene.current.enter(null); return }
    const s = spot3
    act.current = scene.current.enter(specOf(s), (at) => { for (const [k, el] of Object.entries(marksAt.current)) { if (!el) continue; const p = at[k], off = !p || (k !== "us" && at.gone); el.style.opacity = off ? 0 : 1; if (p) { const g = el.offsetWidth / 2 + 10, q = ref.current.clientWidth, l = phone ? 0 : 364; el.style.transform = `translate(-50%, -100%) translate(${Math.min(q - g, Math.max(l + g, p[0])).toFixed(1)}px, ${Math.max(el.offsetHeight + (p[0] + g > q - 210 ? 62 : 10), p[1]).toFixed(1)}px)` } } })
    act.current.mark(s.nudged ? "asked" : s.risk.perDay > 0 ? "burn" : "wait")
  }, [ready, inside]) // eslint-disable-line
  useLayoutEffect(() => { if (spot3 && act.current && W && H) { scene.current.fit(W, H); act.current.fit(W, H, phone ? 0 : 352, foot) } }, [ready, inside, W, H, phone, foot]) // eslint-disable-line
  useEffect(() => { // ekrandan çıkınca durur
    if (!inside || !ready) return undefined
    const see = new IntersectionObserver(([e]) => (e.isIntersecting ? act.current?.start() : act.current?.stop())); see.observe(ref.current)
    return () => see.disconnect()
  }, [inside, ready]) // eslint-disable-line
  const row = queue.some((s) => s.id === event?.id) || !event ? queue : [event, ...queue].slice(0, 7), nextOf = (id) => { const i = row.findIndex((s) => s.id === id), rest = [...row.slice(i + 1), ...row.slice(0, Math.max(0, i))].filter((s) => s.id !== id && !s.nudged && !s.handled); return rest[0] }
  useKeys({ escape: () => onEvent(null) }, Boolean(event) && !open)
  useEffect(() => { if (phone && event) ref.current?.parentElement.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }) }, [phone, Boolean(event)]) // eslint-disable-line

  // Oynat: günde bir adım, sonda durur
  useEffect(() => {
    if (!play) return undefined
    let id, last = performance.now() // saniyede on beş adım; arayı taşıtlar kendi kayar (live.js)
    const step = (n) => { if (n - last < 64) { id = requestAnimationFrame(step); return } const dt = Math.min(160, n - last); last = n; let end = false; moment.set((m) => { const t = (m.at ?? w.now) + dt / 1000 * 2.4 * DAY; end = t >= to; return { ...m, at: Math.min(to, t) } }); if (end) setPlay(false); else id = requestAnimationFrame(step) }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [play]) // eslint-disable-line
  useEffect(() => () => { hideTip(); moment.set((m) => ({ ...m, hover: null })) }, [])

  // Her gemi: yolu, yeri; aynı yerdekiler yan yana durur
  const marks = useMemo(() => {
    if (!v) return []
    const deep = solid && ready, t = L.level(v.k) // deep: karası ve denizi olan sahne
    const list = ships.map((s) => {
      const way = wayOf(s.from, s.to, s.mode), stop = stopOf(way, s), p = spot(s, at, w.now, stop)
      if (!p) return null
      const q = along(way, p.f), m = { s, ...p, stop, way, q, lead: lead.includes(s.id) }, go = moves(m), big = m.lead || m.over, road = s.mode === "truck" || s.mode === "rail", wet = s.mode === "ship" || s.mode === "box"
      const size = [big ? 48 : 29, big ? 64 : 44].map((n, i) => n * LONG[s.mode] * (phone ? [0.62, 0.74][i] : 1)), px = size[0] + (size[1] - size[0]) * t, r = solid ? px * 0.34 : (big ? 17 : near ? 13 : 9) * small, slip = (deep && wet && !go && berth(p.f > 0 ? s.at : s.from, v, Math.round(r * 1.35))) || null, [sx, sy] = slip ?? [0, 0], x = q.x + sx / v.k, y = q.y + sy / v.k
      const land = Boolean(deep && (road || LAND.dry(x, y))), arc = deep && go && s.mode === "air" ? LAND.climb(p.f) : 0, e = v.pt(x, y, (land ? L.ground(x, y, t) : 0) + (solid ? (arc * LIFT) / v.k : 0)), off = go || slip ? 0 : small
      return { ...m, go, big, land, arc, sx, sy, r, size, px3: px, a: go ? q.a : slip ? -14 : -24, px: e.x, py: e.y, x: e.x + (big ? 13 : 7) * off, y: e.y + (big ? 7 : 4) * off }
    }).filter(Boolean)
    part(list, solid ? 1.55 : 1)
    return list.sort((a, c) => a.lead - c.lead) // adı yazılanlar üstte: üst üste gelince onlara basılır
  }, [ships, at, w.now, v, lead, near, small, solid, ready, phone])

  // Adlar: önce seni isteyenler; birbirine ve işaretlere değmeyen ilk yere yazılır. Yakın yer doluysa uzağa, ince bir çizgiyle
  const labels = useMemo(() => {
    if (!v) return { ships: [], dots: [] }
    const face = ref.current ? getComputedStyle(ref.current).fontFamily : "sans-serif", floor = H - foot, taken = [[W - 132, 0, W, 50], [W - 62, 50, W, 176], ...marks.map((m) => [m.x - m.r, m.y - m.r + 3, m.x + m.r, m.y + m.r - 3])], out = [], hit = (r) => r[0] < 6 || r[2] > W - 6 || r[1] < 6 || r[3] > floor - 4 || taken.some((t) => r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1])
    const rank = (m) => (lead.includes(m.s.id) ? 100 - lead.indexOf(m.s.id) : m.s.needs.length ? 2 : 1)
    for (const m of marks.filter((m) => m.x > 0 && m.x < W && m.y > 0 && m.y < floor && (m.lead || all)).sort((a, c) => rank(c) - rank(a))) {
      // Bugün riskteki para (listedekiyle aynı); gün değişince o güne dek yanan
      const note = at == null ? (m.s.risk.total > 0 ? usd(m.s.risk.total) : "") : m.burnt > 500 ? tx(`${usd(m.burnt)} yandı`, `${usd(m.burnt)} burnt`) : "", nw = wide(m.s.label, `560 12.5px ${face}`), tw = Math.ceil(nw + (note ? 7 + wide(note, `560 12.5px ${face}`) + 4 : 0)) + 18, th = 25, r = m.r + 3
      const close = [[m.x + r, m.y - th / 2], [m.x - tw / 2, m.y - r - th], [m.x - tw / 2, m.y + r], [m.x - r - tw, m.y - th / 2], ...[m.y + r, m.y - r - th].flatMap((y) => [[m.x + m.r - tw, y], [m.x - m.r, y]])], far = m.lead ? [34, 52, 74, 100, 130].flatMap((d) => [0.5, 1.5, 0.25, 0.75, 1.25, 1.75, 0, 1, 0.375, 0.625, 1.375, 1.625].map((k) => { const c = Math.cos(k * Math.PI), q = Math.sin(k * Math.PI), cx = m.x + c * d * 1.2, cy = m.y + q * d; return [c > 0.1 ? cx : c < -0.1 ? cx - tw : cx - tw / 2, cy - th / 2, [cx, c > -0.1 && c < 0.1 ? cy - (q * th) / 2 : cy]] })) : []
      const spotAt = [...close, ...far].find(([x, y]) => !hit([x, y, x + tw, y + th]))
      if (!spotAt) continue
      const [x, y, tie] = spotAt; taken.push([x - 3, y - 3, x + tw + 3, y + th + 3]); out.push({ m, note, x, y, tw, th, tie, nx: x + 9 + nw + 7 })
    }
    // Limanlar: dünyada yalnız nokta (adı ipucunda), yaklaşınca yer buldukça ad
    const ports = new Map(); for (const m of marks) for (const p of new Set([m.s.to, m.s.from, m.s.at])) ports.set(p, (ports.get(p) ?? 0) + 1)
    const dots = [...ports].sort((a, c) => c[1] - a[1]).map(([name, n]) => { const g = portAt(name), { x, y } = v.pt(g[0], g[1], L.ground(...g, L.level(v.k))), tw = near ? wide(name, `450 12px ${face}`) : 0, side = near && [[x + 8, "start"], [x - 8 - tw, "end"]].find(([l]) => !hit([l, y - 7, l + tw, y + 7])); if (side) taken.push([side[0], y - 7, side[0] + tw, y + 7]); return { name, n, g, text: side && { x: (side[1] === "start" ? side[0] : side[0] + tw) - x, anchor: side[1] } } })
    return { ships: out, dots }
  }, [marks, W, H, v, lead, all, near, at, phone, foot, solid, ready])

  // Sahneye ver. Yerleri, kamerayı ve etiketleri her karede live.js yürütür; burada yalnız ne çizileceği söylenir
  useLayoutEffect(() => {
    if (!v || inside) return
    const { way: sea, plan, burn, wait } = C, now = hover ?? open
    L.put(marks.map((m) => ({ id: m.s.id, x: m.q.x, y: m.q.y, sx: m.sx, sy: m.sy, ox: m.x - m.px, oy: m.y - m.py, arc: m.arc, land: m.land, turn: m.a, px: m.size, on: now === m.s.id })))
    if (solid && ready && scene.current) {
      const ways = marks.flatMap((m) => {
        const on = now === m.s.id, idle = m.stage === "plan" || m.stage === "load", mid = m.stage === "wait" && m.stop < 1, there = ["wait", "berth"].includes(m.stage) && m.stop === 1
        if (!(m.go || mid || (idle && (near || on)) || (there && on))) return []
        return [{ id: m.s.id, way: m.way, kind: m.s.mode === "air" ? "air" : m.s.mode === "truck" || m.s.mode === "rail" ? "road" : "sea", f: idle ? 0 : there ? 1 : m.f, tone: on && m.over ? burn : idle ? plan : sea, top: on, wide: on ? 3.4 : idle ? 1.4 : 2, fade: now && !on ? 0.3 : idle && !on ? 0.8 : 1 }]
      })
      scene.current.world.set({
        cars: marks.map((m) => ({ id: m.s.id, mode: m.s.mode, coat: coatOf(m.s), load: cargoTone(m.s.cargo), ghost: m.s.stage === "open" })), ways,
        // Kalabalıkta itilen taşıt gerçek yerine ince bir çizgiyle bağlı kalır
        ties: marks.filter((m) => Math.hypot(m.x - m.px, m.y - m.py) > m.r * 1.7).map((m) => ({ id: m.s.id, tone: sea, wide: 1.1, fade: now && now !== m.s.id ? 0.15 : 0.55 })),
        rings: marks.filter((m) => m.stage === "wait" || m.over).map((m) => ({ id: m.s.id, r: m.px3 * 0.6, tone: m.over ? burn : wait, wide: m.over ? 2.4 + Math.min(1, m.burnt / 400000) * 2 : 2, dash: !m.over, fade: now && now !== m.s.id ? 0.4 : 1 })),
        ports: labels.dots.map((p) => p.g),
      })
    }
    L.draw(); L.kick()
  }, [marks, labels, v, ready, C, hover, open, inside, solid]) // eslint-disable-line
  useLayoutEffect(() => { if (L.cam && !L.turnOff) L.dress() })
  useLayoutEffect(() => { sky.current?.removeAttribute("data-ucus") }, [rest])
  useEffect(() => { if (ready) { const id = setTimeout(() => scene.current?.warm(queue[0] && specOf(queue[0])), 900); return () => clearTimeout(id) } return undefined }, [ready]) // eslint-disable-line

  useEffect(() => { const off = ships.map((s) => lightTarget(`ship:${s.id}`, () => { const m = L.at.get(s.id), r = ref.current?.getBoundingClientRect(); return m && r?.width ? { left: r.left + m.px0 - 24, top: r.top + m.py0 - 20, width: 48, height: 40 } : null })); return () => off.forEach((f) => f()) }, [ships]) // eslint-disable-line

  const on = hover ?? open, tag = (k, g) => (el) => { if (el) { el.__yer = g; L.els.set(k, el) } else L.els.delete(k) }, line = (q) => { const f = (n) => n.toFixed(3); return q.length < 3 ? q.map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(y)}`).join("") : `M${f(q[0][0])} ${f(q[0][1])}${q.slice(1, -1).map(([x, y], i) => { const n = q[i + 2], e = i + 2 === q.length - 1; return `Q${f(x)} ${f(y)} ${f(e ? n[0] : (x + n[0]) / 2)} ${f(e ? n[1] : (y + n[1]) / 2)}` }).join("")}` }
  const tell = (e, m) => { moment.set((z) => ({ ...z, hover: m.s.id })); const r = e.currentTarget.getBoundingClientRect(); showTip(r.left + r.width / 2, r.top - 6, tipBox(m.s.label, [[state(m), ""], [`${m.s.from} → ${m.s.to}`, ""], [word(m.s.cargo), fmtTons(m.s.tons)], ...(m.stage === "sea" ? [[m.s.at === m.s.to ? tx("Varış", "Arrives") : m.s.at, fmtDay(m.s.notice)]] : []), ...(m.s.risk.total > 0 ? [[tx("Riskte", "At risk"), usd(m.s.risk.total), "var(--ty-bad)"]] : []), ...(m.burnt > 500 ? [[at == null ? tx("Bugüne dek yanan", "Burnt so far") : tx("O güne dek yanan", "Burnt by then"), usd(m.burnt)]] : [])])) }
  const away = () => { hideTip(); moment.set((z) => ({ ...z, hover: null })) }, show = (id) => { hideTip(); moment.set((z) => ({ ...z, hover: null })); const s = w.byId[id]; if (!fail && stuck(s)) { setPlay(false); onEvent(id) } else onOpen(id) }
  const burn = marks.reduce((a, m) => a + m.burnt, 0), inZone = (z) => { const [a, t, c, d] = boxOf(z); return marks.filter((m) => m.q.x >= a && m.q.x <= c && m.q.y >= t && m.q.y <= d).length }, now = () => { setPlay(false); moment.set((m) => ({ ...m, at: null })) }
  return (
    <div className="td-harita" data-yer={solid || undefined} data-olay={event ? "" : undefined} style={vars(C)}>
      <div className="td-su" ref={ref} data-uzak={on ? "" : undefined} onPointerMove={inside ? (e) => { const q = ref.current.getBoundingClientRect(); act.current?.lean(((e.clientX - q.left) / q.width) * 2 - 1, 1 - ((e.clientY - q.top) / q.height) * 2) } : undefined} data-3b={solid || undefined}>
        {solid ? <canvas ref={gl} key="3b" className="td-3b" data-hazir={ready || undefined} aria-hidden="true" /> : <canvas ref={cv} key="duz" aria-hidden="true" />}
        {W > 0 && H > 0 && (ready || !solid) && !inside && v && <svg ref={sky} data-dalis={event ? "" : undefined} width={W} height={H} role="group" aria-label={tx("Sevkiyatların haritası", "Map of the shipments")}>
          {!solid && <g ref={roads}>{!solid && marks.map((m) => { const q = [m.q.x, m.q.y], i = m.q.i, plan = m.stage === "plan" || m.stage === "load"; return <g key={m.s.id} className="td-yol" data-on={on === m.s.id || undefined} data-plan={plan || undefined}>{(m.go || (m.stage === "wait" && m.stop < 1)) && <path d={line([...m.way.p.slice(0, i + 1), q])} className="td-gecti" />}{(m.go || (plan && (near || on === m.s.id)) || (m.stage === "wait" && m.stop < 1)) && <path d={line(plan ? m.way.p : [q, ...m.way.p.slice(i + 1)])} className="td-kalan" />}{["wait", "berth"].includes(m.stage) && m.stop === 1 && on === m.s.id && <path d={line(m.way.p)} className="td-gecti" />}</g> })}</g>}
          {labels.dots.map((p) => <g key={p.name} ref={tag(`p:${p.name}`, p.g)} className="td-liman" data-tip={tx(`${p.name}, ${p.n} sevkiyat`, `${p.name}, ${p.n} ${p.n === 1 ? "shipment" : "shipments"}`)} onClick={() => { hideTip(); onPlace(p.name) }}><circle r="11" fill="transparent" stroke="none" />{!solid && <circle r={near ? 3 : 2.4} />}{p.text && <text x={p.text.x} y={4} textAnchor={p.text.anchor}>{p.name}</text>}</g>)}
          {marks.map((m) => (
            <g key={m.s.id} ref={tag(`g:${m.s.id}`)} className="td-gemi" data-stage={m.stage} data-dar={(!m.big && !near) || undefined} data-on={on === m.s.id || undefined} role="button" tabIndex={0} aria-label={`${m.s.label}, ${state(m)}`} onClick={() => show(m.s.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(m.s.id) } }} onFocus={(e) => e.currentTarget.matches(":focus-visible") && L.reach(m.s.id) && grab()} onPointerEnter={(e) => e.pointerType !== "touch" && !e.buttons && tell(e, m)} onPointerLeave={away}>
              <circle r={phone ? 20 : Math.max(16, m.r)} fill="transparent" />
              {!solid && m.over && <circle r={14.5 * small} className="td-halka" style={{ strokeWidth: 2 + Math.min(1, m.burnt / 400000) * 3.5 }} />}
              {!solid && m.stage === "wait" && !m.over && <circle r={(m.big ? 14.5 : 9) * small} className="td-halka" data-sakin="" />}
              {!solid && <g transform={`rotate(${m.a.toFixed(1)}) scale(${small})`}><Deck mode={m.s.mode} tone={cargoTone(m.s.cargo)} ghost={m.s.stage === "open"} /></g>}
            </g>))}
          {labels.ships.map(({ m, note, x, y, tw, th, tie, nx }) => { const far = tie && Math.hypot(tie[0] - m.x, tie[1] - m.y); return <g key={m.s.id} ref={tag(`a:${m.s.id}`)} className="td-ad" data-on={on === m.s.id || undefined} onClick={() => show(m.s.id)} onPointerEnter={(e) => e.pointerType !== "touch" && !e.buttons && moment.set((z) => ({ ...z, hover: m.s.id }))} onPointerLeave={away}>{tie && <path d={`M${((tie[0] - m.x) * m.r) / far} ${((tie[1] - m.y) * m.r) / far}L${tie[0] - m.x} ${tie[1] - m.y}`} />}<rect x={x - m.x} y={y - m.y} width={tw} height={th} rx={th / 2} /><text x={x - m.x + 9} y={y - m.y + 16.8}>{m.s.label}</text>{note && <text x={nx - m.x} y={y - m.y + 16.8} data-para="">{note}</text>}</g> })}
        </svg>}
        {spot3 && <div className="td-levha" aria-hidden="true">
          <span key="us" ref={(el) => { marksAt.current.us = el }}><b>{spot3.label}</b>{!phone && <>{fmtTons(spot3.tons)} {word(spot3.cargo)}</>}</span>
          {spot3.hold && <span key="why" ref={(el) => { marksAt.current.why = el }} data-neden="">{spot3.hold.text}</span>}
          {!phone && spot3.line?.of > 1 && <span key="other" ref={(el) => { marksAt.current.other = el }}><b>{w.byId[spot3.line.ids.find((id) => id !== spot3.id)]?.label}</b>{spot3.line.pos > 1 ? tx("sırada önde", "ahead in line") : tx("arkanda", "behind her")}</span>}
        </div>}
        <i className="td-bulut" data-on={cloud || undefined} />
        {(strip || (!phone && event)) && <Film list={row} on={event?.id ?? open} onPick={show} onHover={(id) => moment.set((z) => ({ ...z, hover: id }))} />}
        <span className="td-bakis">{event ? <Button kind="soft" icon={EarthIcon} onClick={() => onEvent(null)}>{tx("Dünyaya dön", "Back to the world")}</Button> : !fail && <Segmented size="sm" label={tx("Bakış", "View")} value={flatten ? "duz" : "3b"} onChange={(x) => view.set((m) => ({ ...m, flat: x === "duz" }))} options={[{ id: "3b", label: "3D", tip: tx("Eğik bakış", "Tilted view") }, { id: "duz", label: tx("Düz", "Flat"), tip: tx("Kuşbakışı", "From above") }]} />}</span>
        {!event && !inside && rest && <span className="td-yakin" role="group" aria-label={tx("Yakınlık", "Zoom")}>
          <button type="button" data-tip={tx("Yakınlaştır", "Zoom in")} data-tip-k="+" aria-label={tx("Yakınlaştır", "Zoom in")} disabled={rest.k >= CLOSEST * 0.98} onClick={() => step(1.7)}><Icon of={PlusSignIcon} /></button>
          <button type="button" data-tip={tx("Uzaklaştır", "Zoom out")} data-tip-k="−" aria-label={tx("Uzaklaştır", "Zoom out")} disabled={rest.k <= L.home.k * 1.01} onClick={() => step(1 / 1.7)}><Icon of={MinusSignIcon} /></button>
          <button type="button" data-tip={tx("İlk görünüm", "Reset view")} data-tip-k="0" aria-label={tx("İlk görünüm", "Reset view")} disabled={!free && zone === home} onClick={() => go(null)}><Icon of={Home01Icon} /></button>
        </span>}
      </div>
      {event && inside === event.id && !cloud && <Event key={event.id} s={event} next={nextOf(event.id)} onNext={() => onEvent(nextOf(event.id)?.id ?? null)} onMore={() => onOpen(event.id)} onShow={(x) => act.current?.hint(x ? x.gain < 0 : false)} onDone={(x) => { if (x.act) act.current?.play(x.act); act.current?.mark(x.act === "go" ? "good" : "asked") }} onBack={() => { act.current?.undo(); act.current?.mark(event.risk.perDay > 0 ? "burn" : "wait") }} />}
      {!event && <footer className="td-kol">
        <Segmented label={tx("Bölge", "Region")} value={free ? "" : zone} onChange={go} options={Object.entries(names()).map(([id, label]) => ({ id, label, n: id === "dunya" ? marks.length : inZone(id) })).filter((z) => z.n || z.id === "dunya" || z.id === zone).map(({ id, label, n }) => ({ id, label, tip: tx(`${n} sevkiyat`, `${n} ${n === 1 ? "shipment" : "shipments"}`) }))} />
        <span className="td-oynat" data-light="gun">
          <Button kind="soft" icon={play ? PauseIcon : PlayIcon} tip={play ? tx("Durdur", "Pause") : tx("Günleri oynat", "Play the days")} aria-label={play ? tx("Durdur", "Pause") : tx("Günleri oynat", "Play the days")} onClick={() => { if (!play && (at ?? 0) >= to) moment.set((m) => ({ ...m, at: null })); setPlay((p) => !p) }} />
          <span className="td-surgu"><Slider label={tx("Gün", "Day")} min={from} max={to} step={HOUR * 12} value={at ?? w.now} mark={w.now} origin={w.now} format={fmtDayLong} onChange={(t) => { setPlay(false); moment.set((m) => ({ ...m, at: Math.abs(t - w.now) < 9 * HOUR ? null : t })) }} /></span>
          <b className="td-tarih">{at == null ? tx("Bugün", "Today") : fmtDayLong(at)}</b>
        </span>
        {at == null ? <Key items={[[tx("Gittiği yol", "Covered"), "", "var(--td-sea)"], [tx("Kalan yol", "To go"), "kesik", "var(--td-sea)"], [tx("Para yakıyor", "Burning money"), "halka", "var(--td-burn)"]]} /> : <span className="td-yanan">{tx("o güne dek yanan", "burnt by then")} <b>{usd(burn)}</b><Button size="sm" kind="ghost" onClick={now}>{tx("Bugüne dön", "Back to today")}</Button></span>}
      </footer>}
    </div>
  )
}
