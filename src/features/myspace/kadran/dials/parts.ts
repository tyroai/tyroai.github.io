/**
 * Kadran yüzlerinin ortak parçaları (prototipten): cam boncuk, görev noktası / sayılı rozet, mesai
 * dışı ay işareti ve gece rozeti, gezinirken gerçek "şimdi"nin soluk çentiği, SVG tanımları.
 */
import { angS, pt, type Point } from "../lib/geometry"
import type { DayItem, DayModel } from "../lib/dayModel"
import { el } from "../lib/svg"

const MOON = "M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"

/** Tanımlar bir kez: taralı desen (mesai sonrası), boncuk ışığı, ay simgesi. */
export function defs(svg: SVGSVGElement): void {
  if (svg.querySelector("#kd-bead")) return
  const d = el("defs", {}, svg)
  const hp = el(
    "pattern",
    {
      id: "kd-hatch",
      patternUnits: "userSpaceOnUse",
      width: 5,
      height: 5,
      patternTransform: "rotate(45)",
    },
    d,
  )
  el("rect", { class: "hatch-bg", width: 5, height: 5 }, hp)
  el("rect", { class: "hatch-fg", width: 2.2, height: 5 }, hp)
  const rg = el("radialGradient", { id: "kd-bead", cx: "38%", cy: "30%", r: "70%" }, d)
  el("stop", { offset: "0%", "stop-color": "white", "stop-opacity": ".85" }, rg)
  el("stop", { offset: "45%", "stop-color": "white", "stop-opacity": ".15" }, rg)
  el("stop", { offset: "100%", "stop-color": "white", "stop-opacity": "0" }, rg)
  const sym = el("symbol", { id: "kd-moon", viewBox: "0 0 24 24" }, d)
  el("path", { d: MOON }, sym)
}

/** Cam boncuk: türün renginde çekirdek, beyaz kenar, üstte ışık. */
export function bead(g: Element, kind: string, id: string, [cx, cy]: Point, r: number, cls = "") {
  const b = el("g", { class: `bead k-${kind}${cls}`, "data-id": id }, g)
  el("circle", { class: "bead-c", cx, cy, r, "data-id": id }, b)
  el("circle", { class: "bead-g", cx, cy, r: r - 0.6 }, b)
  return b
}

/** Dokunma payı: görünmez kalın halka (parmak 44 px'e yakın). */
export function hit(g: Element, id: string, [cx, cy]: Point, width = 22) {
  el("circle", { class: "hit", cx, cy, r: 3, "stroke-width": width, "data-id": id }, g)
}

/** Görev noktası; aynı saatteki görevler beyaz cam rozette sayıyla (grubun ilkinde). */
export function taskDot(g: Element, model: DayModel, x: DayItem, at: Point, r: number) {
  if (x.group && x.group[0] !== x.id) return
  const n = x.group ? x.group.length : 1
  // Rozet açık görevleri sayar: tamamlanan düşer (hepsi bittiyse toplam, soluk).
  const open = x.group
    ? x.group.filter((id) => !model.items.find((y) => y.id === id)?.done).length
    : x.done
      ? 0
      : 1
  // Açık görev saati geçse de soluk çizilmez (gecikmiş iş hâlâ yapılacak); yalnız biten.
  const allDone = open === 0
  const [cx, cy] = at
  if (n > 1) {
    const b = el("g", { class: `badge k-task${allDone ? " done" : ""}`, "data-id": x.id }, g)
    el("circle", { class: "badge-c", cx, cy, r: r + 4, "data-id": x.id }, b)
    el("circle", { class: "bead-g", cx, cy, r: r + 3.4 }, b)
    el("text", { class: "badge-n", x: cx, y: cy }, b).textContent = String(open || n)
  } else bead(g, "task", x.id, at, r + 0.8, allDone ? " done" : "")
  hit(g, x.id, at)
}

/** Mesai dışı toplantının başında küçük ay. */
export function nightMark(g: Element, [cx, cy]: Point, id: string) {
  const m = el("g", { class: "night-mk", "data-id": id }, g)
  el("circle", { cx, cy, r: 6.4 }, m)
  el("use", { href: "#kd-moon", x: cx - 4.2, y: cy - 4.2, width: 8.4, height: 8.4 }, m)
}

/** 20:00 sonrası işler (12 saatlik kadranda sabahın üstüne binerdi): 8 hizasında sayılı ay rozeti. */
export function nightBadge(g: Element, [cx, cy]: Point, list: DayItem[]) {
  if (!list.length) return
  const b = el("g", { class: "night-bd", "data-id": list[0].id }, g)
  el("rect", { x: cx - 16, y: cy - 9.5, width: 32, height: 19, rx: 9.5 }, b)
  el("use", { href: "#kd-moon", x: cx - 11, y: cy - 5, width: 10, height: 10 }, b)
  el("text", { x: cx + 5.5, y: cy + 0.4 }, b).textContent = String(list.length)
  hit(g, list[0].id, [cx, cy], 26)
}

/** Gezinirken gerçek "şimdi"nin yeri soluk bir çentik: nereye döneceğin görünür. */
export function nowGhost(
  svg: SVGSVGElement,
  scrubbing: boolean,
  real: number,
  r1: number,
  r2: number,
) {
  let gh = svg.querySelector("#kd-ghost")
  if (!scrubbing) {
    gh?.remove()
    return
  }
  if (!gh) gh = el("g", { id: "kd-ghost", class: "now-ghost" }, svg)
  gh.textContent = ""
  const ang = angS(real)
  const [x1, y1] = pt(r1, ang)
  const [x2, y2] = pt(r2, ang)
  const [dx, dy] = pt(r2 + 6, ang)
  el("line", { x1, y1, x2, y2 }, gh)
  el("circle", { cx: dx, cy: dy, r: 3.2 }, gh)
}
