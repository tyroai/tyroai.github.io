/**
 * Dijital kadran: Klasik'in yuvarlak camı ve günün halkası, ibre yok. Ortada ince büyük rakamlarla
 * saat, üstünde tarih, altında sıradaki iş; "şimdi" halkada parlak bir boncuk ve kısa çizgi.
 */
import { angS, pt } from "../lib/geometry"
import { hhmm, nextItem } from "../lib/dayModel"
import { el, group } from "../lib/svg"
import {
  RS,
  buildTicks,
  buildTrack,
  dayMonth,
  drawDay,
  drawDusk,
  dur,
  shorten,
  tipAt,
  weekdayShort,
} from "./classicParts"
import { defs, nowGhost } from "./parts"
import { drawWorkRing } from "./workRing"
import type { DialCtx, DialFace } from "./types"
import "./digital.css"

const ID = {
  dusk: "kd-d-dusk",
  arcs: "kd-d-arcs",
  now: "kd-d-now",
  top: "kd-d-top",
} as const

// Halkanın dört ana saati yazıyla (günün saatleri: 09 sabah, 18 akşam).
const LABELS: [number, string][] = [
  [12, "12"],
  [15, "15"],
  [18, "18"],
  [9, "09"],
]

function drawCenter(g: SVGGElement, ctx: DialCtx): void {
  const { model, now, t } = ctx
  g.textContent = ""
  el("text", { class: "dg-date", x: 0, y: -50 }, g).textContent =
    `${weekdayShort(ctx)} · ${dayMonth(ctx)}`
  // Saat yukarı yuvarlanmaz: 13:20:40 hâlâ 13:20.
  const [hh, mm] = hhmm(Math.floor(now)).split(":")
  const time = el("text", { class: "dg-time num", x: 0, y: 2 }, g)
  el("tspan", {}, time).textContent = hh
  el("tspan", { class: ctx.scrubbing ? "dg-colon" : "dg-colon blink" }, time).textContent = ":"
  el("tspan", {}, time).textContent = mm
  if (ctx.scrubbing) return
  const n = nextItem(model, now)
  const over = now >= model.work.end
  let k: string
  let v: string
  if (!n) {
    k = t(over ? "kadran.dijital.workDone" : "kadran.dijital.empty")
    v = over
      ? t("kadran.dijital.tomorrow", { time: hhmm(model.work.start) })
      : t("kadran.dijital.breathe")
  } else if (n.start <= now) {
    k = t("kadran.dijital.now")
    v = t("kadran.dijital.left", { d: dur(t, Math.ceil(n.end - now)) })
  } else {
    k = t("kadran.dijital.next", { time: hhmm(n.start) })
    v = t("kadran.dijital.in", { d: dur(t, Math.ceil(n.start - now)) })
  }
  el("text", { class: "dg-k", x: 0, y: 44 }, g).textContent = k
  el("text", { class: "dg-v", x: 0, y: 61 }, g).textContent = n
    ? shorten(n.title.split(" · ")[0], 24)
    : v
  if (n) el("text", { class: "dg-w num", x: 0, y: 76 }, g).textContent = v
}

export const digital: DialFace = {
  id: "dijital",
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
    for (const [h, lab] of LABELS) {
      const [x, y] = pt(106, angS(h * 60))
      el("text", { class: "dg-hl num", x, y }, tk).textContent = lab
    }
    el("g", { id: ID.now }, svg)
    el("g", { id: ID.top }, svg)
  },
  draw(svg, ctx) {
    const { model, now } = ctx
    nowGhost(svg, ctx.scrubbing, ctx.real, RS - 10, RS + 10)
    drawDusk(group(svg, ID.dusk), ctx.sunset, model.night)
    const arcs = group(svg, ID.arcs)
    drawDay(arcs, ctx)
    const nw = group(svg, ID.now)
    nw.textContent = ""
    const a = angS(now)
    const [x1, y1] = pt(RS - 9, a)
    const [x2, y2] = pt(RS + 9, a)
    const [bx, by] = pt(RS, a)
    el("line", { class: "dg-now", x1, y1, x2, y2 }, nw)
    el("circle", { class: "dg-now-h", cx: bx, cy: by, r: 4.6 }, nw)
    drawCenter(group(svg, ID.top), ctx)
    drawWorkRing(svg, ctx, arcs)
  },
  pill: () => 56,
}
