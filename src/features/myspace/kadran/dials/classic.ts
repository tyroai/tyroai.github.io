/**
 * Klasik kadran: günün tek halkası (12 saat = 360°, 08–20 bir tur) üstünde akrep ve yelkovan.
 * Ortadaki tarih ve "Sıradaki" bilgisi ibrelerin uğramadığı yere oturur; gezinirken bilgi yerini
 * "Şimdi" kapsülüne bırakır (`pill`). Saniye ibresi ayrı katmanda CSS ile döner (kare başına JS yok).
 */
import { angS, near, pt } from "../lib/geometry"
import { hhmm, nextItem } from "../lib/dayModel"
import { el, group } from "../lib/svg"
import {
  RS,
  buildTicks,
  buildTrack,
  dayOfMonth,
  drawDay,
  drawDusk,
  dur,
  tipAt,
  weekdayShort,
} from "./classicParts"
import { defs, nowGhost } from "./parts"
import { drawWorkRing } from "./workRing"
import type { DialCtx, DialFace } from "./types"

const ID = {
  dusk: "kd-c-dusk",
  arcs: "kd-c-arcs",
  comp: "kd-c-comp",
  sun: "kd-c-sun",
  hands: "kd-c-hands",
  sec: "kd-c-sec",
} as const

// Tarih dört yerden birine (tepe, alt, sağ, sol), bilgi tepeye ya da alta.
const DATE_AT: Record<number, [number, number]> = {
  0: [0, -56],
  180: [0, 46],
  90: [58, -8],
  270: [-58, -8],
}

/**
 * Akrep ve yelkovanın uğramadığı yerler: bilgi önce alta (akrep 2, yelkovan 1 puan "dolu"),
 * doluysa tepeye; tarih kalan üç yerin en boşuna.
 */
export function zones(now: number): { info: 0 | 180; date: number } {
  const hA = angS(now)
  const mA = ((now % 60) / 60) * 360
  const busy = (z: number) => (near(hA, z) ? 2 : 0) + (near(mA, z) ? 1 : 0)
  const info = busy(180) > busy(0) ? 0 : 180
  const date = [0, 180, 90, 270].filter((z) => z !== info).sort((a, b) => busy(a) - busy(b))[0]
  return { info, date }
}

function drawComp(g: SVGGElement, ctx: DialCtx): void {
  const { now, t } = ctx
  g.textContent = ""
  const { info, date } = zones(now)
  const [dx, dy] = DATE_AT[date]
  el("text", { class: "cp-l", x: dx, y: dy }, g).textContent = weekdayShort(ctx)
  el("text", { class: "cp-v", x: dx, y: dy + 16 }, g).textContent = dayOfMonth(ctx)
  // Gezinirken bu yer "Şimdi" kapsülünün.
  if (ctx.scrubbing) return
  const iy = info === 0 ? -98 : 0
  const n = nextItem(ctx.model, now)
  if (!n) {
    // Hiç kayıt yoksa "gün tamam" yanıltır: takvim boş.
    const empty = !ctx.model.items.some((x) => !x.prop)
    el("text", { class: "cp-l", x: 0, y: 46 + iy }, g).textContent = t(
      empty ? "kadran.saat.empty" : "kadran.saat.dayDone",
    )
    return
  }
  const on = n.start <= now
  el("text", { class: "cp-l", x: 0, y: 42 + iy }, g).textContent = t(
    on ? "kadran.saat.now" : "kadran.saat.next",
  )
  el("text", { class: "cp-a", x: 0, y: 59 + iy }, g).textContent = on
    ? t("kadran.saat.left", { d: dur(t, Math.ceil(n.end - now)) })
    : `${hhmm(n.start)} · ${dur(t, Math.ceil(n.start - now))}`
}

/** Gün batımı noktası: halkanın dışında, batış saatinin yerinde. */
function drawSun(g: SVGGElement, sunset: number | null, night: number): void {
  const key = String(sunset ?? "")
  if (g.dataset.at === key) return
  g.dataset.at = key
  g.textContent = ""
  if (sunset == null || sunset >= night) return
  const [cx, cy] = pt(158.5, angS(sunset))
  el("circle", { class: "sun", cx, cy, r: 2.6 }, g)
}

/**
 * Saniye ibresi: 60 adımlı CSS dönüşü; gecikmesi saatin saniyesinden. Her çizimde yeniden kurulur:
 * dinlenme kipi döngüyü durdurup bıraktığında kayan saniye dakikada bir düzelir. Gezinirken ve
 * azaltılmış harekette yok.
 */
function drawSeconds(svg: SVGSVGElement, ctx: DialCtx): void {
  svg.querySelector(`#${ID.sec}`)?.remove()
  if (ctx.scrubbing || ctx.reduce) return
  const d = new Date()
  const s = d.getSeconds() + d.getMilliseconds() / 1000
  const g = el("g", { id: ID.sec, class: "sec", style: `animation-delay:${(-s).toFixed(3)}s` }, svg)
  el("line", { class: "hand-sec", x1: 0, y1: 24, x2: 0, y2: -128, "stroke-width": 1.4 }, g)
  el("circle", { class: "sec-c", r: 3.2 }, g)
}

export const classic: DialFace = {
  id: "saat",
  vb: 160,
  r: RS,
  workRing: true,
  tipPos: tipAt,
  build(svg) {
    defs(svg)
    const dusk = buildTrack(svg)
    dusk.id = ID.dusk
    el("g", { id: ID.arcs }, svg)
    const tk = buildTicks(svg)
    for (let n = 1; n <= 12; n++) {
      const [x, y] = pt(104, n * 30)
      el("text", { class: "nm", x, y }, tk).textContent = String(n)
    }
    el("g", { id: ID.comp }, svg)
    el("g", { id: ID.sun }, svg)
    const hands = el("g", { id: ID.hands, class: "hands" }, svg)
    el("line", { class: "hand hh", x1: 0, y1: 10, x2: 0, y2: -66, "stroke-width": 6 }, hands)
    el("line", { class: "hand hm", x1: 0, y1: 12, x2: 0, y2: -112, "stroke-width": 4 }, hands)
    el("circle", { class: "cap", r: 5.2 }, hands)
    el("circle", { class: "cap-i", r: 1.8 }, hands)
  },
  draw(svg, ctx) {
    const { model, now } = ctx
    nowGhost(svg, ctx.scrubbing, ctx.real, RS - 10, RS + 10)
    drawDusk(group(svg, ID.dusk), ctx.sunset, model.night)
    const arcs = group(svg, ID.arcs)
    drawDay(arcs, ctx)
    drawComp(group(svg, ID.comp), ctx)
    drawSun(group(svg, ID.sun), ctx.sunset, model.night)
    const hands = group(svg, ID.hands)
    hands.querySelector(".hh")?.setAttribute("transform", `rotate(${angS(now).toFixed(2)})`)
    hands
      .querySelector(".hm")
      ?.setAttribute("transform", `rotate(${(((now % 60) / 60) * 360).toFixed(2)})`)
    drawSeconds(svg, ctx)
    drawWorkRing(svg, ctx, arcs)
  },
  pill: (ctx) => (zones(ctx.now).info === 0 ? -50 : 50),
}
