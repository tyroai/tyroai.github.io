/**
 * Akıllı kadran (Jarvis): yüzün kendi kutusu yok, kartın zemininde çizilir. Tür başına bir halka
 * (TYRO · toplantı · odak · teslim), ortada AI çekirdeği (saat + yavaş dalga), köşelerde dört büyük
 * gösterge. Süpürge bir kez çizilir, şimdiye CSS geçişiyle döner; mesai halkası bu yüzde yok.
 */
import { angS, arcS, laneGeom, pt, type Point } from "../lib/geometry"
import {
  hhmm,
  laneOf,
  workState,
  type DayItem,
  type DayModel,
  type TyroItem,
} from "../lib/dayModel"
import { el } from "../lib/svg"
import { bead, defs, hit, nightBadge, nowGhost, taskDot } from "./parts"
import type { DialCtx, DialFace } from "./types"
import "./smart.css"

/** Tür başına halka yarıçapı (dıştan içe). */
const JR = { tyro: 117, meet: 105, focus: 92, task: 80 } as const
type Ring = keyof typeof JR

const ringOf = (x: DayItem | TyroItem): Ring =>
  "at" in x ? "tyro" : x.kind === "trip" ? "meet" : x.kind

/** Köşe göstergeleri: [yatay yön, üstte mi, sözlük anahtarı]; anahtarlar düz yazı (kullanılan-anahtar denetimi görsün). */
const CORNERS = [
  [-1, true, "kadran.smart.agenda"],
  [1, true, "kadran.smart.focus"],
  [-1, false, "kadran.smart.work"],
  [1, false, "kadran.smart.tips"],
] as const

interface Refs {
  data: SVGGElement
  sweep: SVGGElement
  time: SVGTextElement
  stat: SVGTextElement
  labels: SVGTextElement[]
  values: SVGTextElement[]
  /** Süpürgenin açısı (sarmalanmış): 12'yi geçerken geri dönmesin. */
  ang: number | null
}
const refs = new WeakMap<SVGSVGElement, Refs>()

type LaneInfo = { lane: number; lanes: number }
const laneCache = new WeakMap<DayModel, Map<string, LaneInfo>>()

/**
 * Bu yüz şeritleri tür başına ayırır (toplantılar bir halkada, odaklar öbüründe): modelin tek
 * halkalı şeridine dokunmadan kopyalarda hesaplanır, model başına bir kez.
 */
function lanesOf(model: DayModel): Map<string, LaneInfo> {
  const cached = laneCache.get(model)
  if (cached) return cached
  const out = new Map<string, LaneInfo>()
  const arcs = model.items.filter((x) => x.kind !== "task" && !x.late)
  const groups = [
    arcs.filter((x) => x.kind === "meet" || x.kind === "trip"),
    arcs.filter((x) => x.kind === "focus"),
  ]
  for (const g of groups) {
    const copies = g.map((x) => ({ ...x }))
    laneOf(copies)
    for (const c of copies) out.set(c.id, { lane: c.lane ?? 0, lanes: c.lanes ?? 1 })
  }
  laneCache.set(model, out)
  return out
}

const two = (n: number) => String(n).padStart(2, "0")

function buildDefs(svg: SVGSVGElement) {
  const d = el("defs", {}, svg)
  // Açık temada çekirdek beyaz cam: üstten aydınlık, kenara doğru hafif mavi.
  const cg = el("radialGradient", { id: "kd-jv-core", cx: "50%", cy: "35%", r: "70%" }, d)
  el("stop", { offset: 0, "stop-color": "rgb(255,255,255)" }, cg)
  el("stop", { offset: 1, "stop-color": "rgb(234,241,250)" }, cg)
  // Işık nabzı: saatin arkasında yumuşak parıltı.
  const ng = el("radialGradient", { id: "kd-jv-nuc", cx: "50%", cy: "50%", r: "50%" }, d)
  el("stop", { offset: 0, class: "jv-nuc-0" }, ng)
  el("stop", { offset: 0.55, class: "jv-nuc-1" }, ng)
  el("stop", { offset: 1, class: "jv-nuc-2" }, ng)
}

/** Dış çentik halkası (3°'de bir = 6 dk; yarım saatte uzun, saatte en uzun), saat rakamları, tutamaklar. */
function buildBase(svg: SVGSVGElement) {
  const base = el("g", { class: "jv-base" }, svg)
  for (let i = 0; i < 120; i++) {
    const a = i * 3
    const hour = i % 10 === 0
    const half = i % 5 === 0
    const [x1, y1] = pt(152, a)
    const [x2, y2] = pt(hour ? 141 : half ? 145.5 : 148.5, a)
    el(
      "line",
      { class: "jv-tk" + (hour ? " h" : half ? " m" : ""), x1, y1, x2, y2, style: `--i:${i}` },
      base,
    )
  }
  for (let h = 8; h <= 19; h++) {
    const [x, y] = pt(132, angS(h * 60))
    el("text", { class: "jv-hl", x, y }, base).textContent = two(h)
  }
  // Süs halkaları: yavaşça ters yönlerde döner.
  el("circle", { class: "jv-rot r1", r: 123 }, base)
  const r2 = el("g", { class: "jv-rot r2" }, base)
  for (const a0 of [20, 140, 260]) {
    const [x1, y1] = pt(119, a0)
    const [x2, y2] = pt(119, a0 + 46)
    el("path", { d: `M${x1} ${y1}A119 119 0 0 1 ${x2} ${y2}` }, r2)
  }
  el("circle", { class: "jv-trk", r: JR.meet, "stroke-width": 12 }, base)
  el("circle", { class: "jv-trk", r: JR.focus, "stroke-width": 11 }, base)
}

/** Radar süpürgesi: 0°'de bir kez çizilir, `draw` döndürür (dakikada zıplamaz). */
function buildSweep(svg: SVGSVGElement): SVGGElement {
  const sw = el("g", { class: "jv-sweep" }, svg)
  const N = 14
  for (let i = 0; i < N; i++) {
    const a1 = -36 + (i * 36) / N
    const a2 = a1 + 36 / N + 0.4
    const [x1, y1] = pt(54, a1)
    const [x2, y2] = pt(150, a1)
    const [x3, y3] = pt(150, a2)
    const [x4, y4] = pt(54, a2)
    const k = (i + 1) / N
    el(
      "path",
      {
        class: "jv-sw",
        d: `M${x1} ${y1}L${x2} ${y2}A150 150 0 0 1 ${x3} ${y3}L${x4} ${y4}A54 54 0 0 0 ${x1} ${y1}Z`,
        style: `opacity:${(0.14 * k * k).toFixed(3)}`,
      },
      sw,
    )
  }
  const [lx1, ly1] = pt(54, 0)
  const [lx2, ly2] = pt(139, 0)
  el("line", { class: "jv-now", x1: lx1, y1: ly1, x2: lx2, y2: ly2 }, sw)
  el("circle", { class: "jv-now-d", cx: lx2, cy: ly2, r: 3.2 }, sw)
  return sw
}

/** Çekirdek: TYRO'nun AI çekirdeği (nabız, ışınsal dalga), saat ve "seçtiğin an" notu. */
function buildCore(svg: SVGSVGElement) {
  const core = el("g", { class: "jv-core" }, svg)
  el("circle", { class: "jv-c0", r: 50 }, core)
  el("circle", { class: "jv-c1", r: 46 }, core)
  el("circle", { class: "jv-nuc", r: 30, fill: "url(#kd-jv-nuc)" }, core)
  // 64 ince çizgi, boyları sabit bir dalga; parlaklık sırayla dolaşır (düşünüyor hissi).
  const wv = el("g", { class: "jv-wave" }, core)
  for (let i = 0; i < 64; i++) {
    const a = i * 5.625
    const len = 3 + 3.2 * Math.abs(Math.sin(i * 0.55)) + 2.2 * Math.abs(Math.sin(i * 1.7 + 1))
    const [x1, y1] = pt(31, a)
    const [x2, y2] = pt(31 + len, a)
    el("line", { x1, y1, x2, y2, style: `--i:${i}` }, wv)
  }
  el("circle", { class: "jv-rot r3", r: 43 }, core)
  const time = el("text", { class: "jv-time", x: 0, y: 0 }, core)
  const stat = el("text", { class: "jv-stat", x: 0, y: 15 }, core)
  return { time, stat }
}

function build(svg: SVGSVGElement) {
  defs(svg)
  buildDefs(svg)
  buildBase(svg)
  const sweep = buildSweep(svg)
  const data = el("g", { class: "jv-data" }, svg)
  const { time, stat } = buildCore(svg)
  // Köşe göstergeleri kişisel sayı taşır (toplantı, mesai): Sunum modunda rakamlar noktaya döner.
  const read = el("g", { class: "jv-read", "data-private": "" }, svg)
  const labels: SVGTextElement[] = []
  const values: SVGTextElement[] = []
  for (const [sx, top] of CORNERS) {
    // Köşe yuvarlağına değmesin: içeri çekilmiş konum.
    const x = sx * 156
    const y = top ? -150 : 140
    const an = sx < 0 ? "start" : "end"
    labels.push(el("text", { class: "jv-ro-l", x, y, "text-anchor": an }, read))
    values.push(el("text", { class: "jv-ro-v", x, y: y + 14, "text-anchor": an }, read))
  }
  refs.set(svg, { data, sweep, time, stat, labels, values, ang: null })
}

/** Süpürgeyi şimdiye döndürür: en kısa yoldan (12'yi geçerken geri dönmesin). */
function turnSweep(r: Refs, now: number, reduce: boolean) {
  const a = angS(now)
  if (r.ang === null) r.ang = a
  else {
    let d = a - (((r.ang % 360) + 360) % 360)
    if (d > 180) d -= 360
    if (d < -180) d += 360
    r.ang += d
  }
  r.sweep.style.transition = reduce ? "none" : ""
  r.sweep.style.transform = `rotate(${r.ang.toFixed(2)}deg)`
}

function drawData(g: SVGGElement, ctx: DialCtx) {
  const { model, now } = ctx
  const lanes = lanesOf(model)
  g.textContent = ""
  for (const x of model.items) {
    if (x.late) continue
    const past = x.end <= now
    if (x.kind === "task") {
      taskDot(g, model, x, pt(JR.task, angS(x.start)), 5.8)
      continue
    }
    const k = ringOf(x)
    // Çubuklar Klasik'e yakın kalınlıkta (ürün sahibi); halkalar arası 12–13 birim, birbirine değmez.
    const [lr, lw] = laneGeom(lanes.get(x.id) ?? x, JR[k], k === "meet" ? 11 : 10)
    const d = arcS(lr, x.start + 2, x.end - 2)
    const cls = x.prop ? "prop" : x.invite ? "invite" : x.kind
    el(
      "path",
      {
        class: `arc ${cls}${past ? " past" : ""}${x.conflict ? " clash" : ""}${x.after ? " after" : ""}`,
        d,
        "stroke-width": lw,
        style: `--w:${lw}px`,
        "data-id": x.id,
      },
      g,
    )
    el("path", { class: "hit", d, "data-id": x.id }, g)
  }
  for (const a of model.tyro) {
    const at: Point = pt(JR.tyro, angS(a.at))
    bead(g, "tyro", a.id, at, 5.4, a.at <= now && a.status === "ok" ? " past" : "")
    hit(g, a.id, at, 24)
  }
  nightBadge(
    g,
    pt(152, angS(model.night) - 10),
    model.items.filter((x) => x.late),
  )
}

/** Köşe göstergelerinin değerleri: toplantı kalanı/toplamı, kalan odak, mesai yüzdesi, öneri sayısı. */
function readouts(ctx: DialCtx): string[] {
  const { model, now } = ctx
  const meets = model.items.filter((x) => x.kind === "meet")
  const left = meets.filter((x) => x.end > now).length
  // Odak: takvimdeki bloklar; TYRO'nun önerisi eklenmedikçe planlı odak sayılmaz.
  const focusMin = Math.round(
    model.items
      .filter((x) => x.kind === "focus" && !x.prop && x.end > now)
      .reduce((s, x) => s + x.end - Math.max(now, x.start), 0),
  )
  const wait = model.tyro.filter((x) => x.status === "wait").length
  return [
    `${two(left)}/${two(meets.length)}`,
    `${two(Math.floor(focusMin / 60))}:${two(focusMin % 60)}`,
    `%${Math.round(workState(model, now).pc)}`,
    two(wait),
  ]
}

function draw(svg: SVGSVGElement, ctx: DialCtx) {
  const r = refs.get(svg)
  if (!r) return
  const { now, t } = ctx
  drawData(r.data, ctx)
  nowGhost(svg, ctx.scrubbing, ctx.real, 80, 118)
  turnSweep(r, now, ctx.reduce)
  // Çekirdekte yalnız saat; gezinirken altında küçük bir "seçtiğin an" notu.
  r.time.textContent = hhmm(Math.floor(now))
  r.stat.textContent = ctx.scrubbing ? t("kadran.smart.picked") : ""
  const vals = readouts(ctx)
  CORNERS.forEach(([, , key], i) => {
    r.labels[i].textContent = t(key)
    r.values[i].textContent = vals[i]
  })
}

export const smart: DialFace = {
  id: "jarvis",
  vb: 160,
  r: 104,
  workRing: false,
  build,
  draw,
  tipPos: (item, mid) => pt(JR[ringOf(item)], angS(mid)),
  pill: () => 66,
}
