import { getDateTimeFormat } from "@/lib/intl-cache"
import { angS, arcS, laneGeom, near, pt, type Point } from "../lib/geometry"
import { el } from "../lib/svg"
import { bead, hit, nightBadge, nightMark, taskDot } from "./parts"
import { RING_R } from "./workRing"
import type { DayItem, DialCtx, TyroItem } from "./types"
import "./classic.css"

export const RS = 138
export const WS = 12
export const RT = 150.5

export const tipAt = (x: DayItem | TyroItem, mid: number): Point =>
  pt("at" in x ? RT : RS, angS(mid))

export function buildTrack(svg: SVGSVGElement): SVGGElement {
  const g = el("g", {}, svg)
  el("circle", { class: "trk", r: RS, "stroke-width": WS }, g)
  return el("g", { class: "kd-c-dusk" }, g)
}

export function drawDusk(g: SVGGElement, sunset: number | null, night: number): void {
  const key = String(sunset ?? "")
  if (g.dataset.at === key) return
  g.dataset.at = key
  g.textContent = ""
  if (sunset == null || sunset >= night) return
  el("path", { class: "dusk", d: arcS(RS, sunset, night), "stroke-width": WS }, g)
}

export function buildTicks(svg: SVGSVGElement): SVGGElement {
  const tk = el("g", {}, svg)
  for (let i = 0; i < 60; i++) {
    const h = i % 5 === 0
    const [x1, y1] = pt(h ? 119 : 123, i * 6)
    const [x2, y2] = pt(128, i * 6)
    el("line", { class: h ? "tk h" : "tk", x1, y1, x2, y2 }, tk)
  }
  return tk
}

export function drawDay(g: SVGGElement, ctx: DialCtx): void {
  const { model, now } = ctx
  g.textContent = ""
  for (const x of model.items) {
    if (x.late) continue
    const past = x.end <= now
    if (x.kind === "task") {
      taskDot(g, model, x, pt(RS, angS(x.start)), 5.6)
      continue
    }
    const [lr, lw] = laneGeom(x, RS, WS)
    const a = x.start + 3
    const d = arcS(lr, a, Math.max(a + 1, x.end - 3))
    const cls = `arc ${x.prop ? "prop" : x.invite ? "invite" : x.kind}${past ? " past" : ""}${
      x.conflict ? " clash" : ""
    }${x.after ? " after" : ""}`
    el("path", { class: cls, d, "stroke-width": lw, style: `--w:${lw}px`, "data-id": x.id }, g)
    el("path", { class: "hit", d, "data-id": x.id }, g)
    if (x.after) nightMark(g, pt(lr, angS(Math.max(x.start, model.work.end) + 3)), x.id)
  }
  const late = model.items.filter((x) => x.late)
  const { start, end } = model.work
  const nightAt = angS(model.night)
  const lens = ctx.workRing && now > start && near(angS(Math.min(end, now)), nightAt, 12)
  nightBadge(g, pt(ctx.workRing ? RING_R : RT, nightAt - (lens ? 12 : 0)), late)
  for (const a of model.tyro) {
    const at = pt(RT, angS(a.at))
    bead(g, "tyro", a.id, at, 5.4, a.at <= now && a.status === "ok" ? " past" : "")
    hit(g, a.id, at, 20)
  }
}

export function dur(t: DialCtx["t"], m: number): string {
  const v = Math.max(0, Math.round(m))
  if (v < 60) return t("kadran.saat.durM", { m: v })
  const h = Math.floor(v / 60)
  return v % 60 ? t("kadran.saat.durHM", { h, m: v % 60 }) : t("kadran.saat.durH", { h })
}

const upper = (s: string, locale: string) => s.toLocaleUpperCase(locale).replace(".", "")

export const weekdayShort = (ctx: DialCtx): string =>
  upper(getDateTimeFormat(ctx.locale, { weekday: "short" }).format(ctx.date), ctx.locale)

export const dayOfMonth = (ctx: DialCtx): string =>
  getDateTimeFormat(ctx.locale, { day: "numeric" }).format(ctx.date)

export const dayMonth = (ctx: DialCtx): string =>
  upper(
    getDateTimeFormat(ctx.locale, { day: "numeric", month: "long" }).format(ctx.date),
    ctx.locale,
  )

export const shorten = (s: string, n: number): string =>
  s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s
