/**
 * Tyro — Anasayfa'nın varsayılan kadranı: ortada TYRO maskotu (HTML katmanı `TyroLayer`), çevresinde
 * günün tek halkası. Her saate küçük çentik, dört ana saat yazısı, şu anki saat dilimi halkada hafif
 * bant, merkezden şimdiye kesik çizgili el; işler halkada yay ya da boncuk, TYRO'nun önerileri
 * halkanın dışında küçük boncuk. Maskot ve balon SVG'de değil: ifade, bakış ve konuşma React'te.
 */
import { angS, arcS, laneGeom, pt } from "../lib/geometry"
import { el, group } from "../lib/svg"
import { bead, defs, hit, nightBadge, nowGhost, taskDot } from "./parts"
import { drawWorkRing } from "./workRing"
import type { DialCtx, DialFace } from "./types"
import "./tyro.css"

// Gün halkası Klasik'le aynı kalınlıkta (12; ürün sahibi: çubuklar ve noktalar Klasik gibi);
// öneri boncukları halkanın dışında, mesai merceğinin (≥ 157) içinde.
const IR = 141
const W = 12
const TYRO_R = 152.5
const LABEL_R = 118
/** Dört ana saat: yazıları hep görünür; şu anki saat onlardan biriyse o vurgulanır. */
const FIXED: [number, string][] = [
  [12, "12"],
  [15, "15"],
  [18, "18"],
  [9, "09"],
]
const pad = (h: number) => String(h).padStart(2, "0")

function build(svg: SVGSVGElement) {
  defs(svg)
  el("circle", { class: "trk", r: IR, "stroke-width": W }, svg)
  const tk = el("g", { class: "in-tks" }, svg)
  for (let i = 0; i < 12; i++) {
    const [x1, y1] = pt(128, i * 30)
    const [x2, y2] = pt(133, i * 30)
    el("line", { class: "in-tk", x1, y1, x2, y2 }, tk)
  }
  for (const [h, lab] of FIXED) {
    const [x, y] = pt(LABEL_R, angS(h * 60))
    el("text", { class: "in-hl num", x, y, "data-h": h, "data-lab": lab }, svg).textContent = lab
  }
  el("text", { class: "in-hl cur num", id: "kd-in-curh", x: 0, y: 0 }, svg)
  el("g", { id: "kd-in-arcs" }, svg)
  el("g", { id: "kd-in-now" }, svg)
  el("text", { class: "in-time num", id: "kd-in-time", x: 0, y: -86 }, svg)
}

function drawArcs(g: SVGGElement, ctx: DialCtx) {
  const { model, now } = ctx
  g.textContent = ""
  for (const x of model.items) {
    if (x.late) continue
    const past = x.end <= now
    if (x.kind === "task") {
      taskDot(g, model, x, pt(IR, angS(x.start)), 5.6)
      continue
    }
    const [lr, lw] = laneGeom(x, IR, W)
    const d = arcS(lr, x.start + 3, x.end - 3)
    const cls = [
      "arc",
      x.prop ? "prop" : x.invite ? "invite" : x.kind,
      past && "past",
      x.conflict && "clash",
      x.after && "after",
    ]
    el(
      "path",
      {
        class: cls.filter(Boolean).join(" "),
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
    const at = pt(TYRO_R, angS(a.at))
    // Öneri boncuğu dört kadranda aynı boyda (ürün sahibi: 4 küçük kalıyordu).
    bead(g, "tyro", a.id, at, 5.4, a.at <= now && a.status === "ok" ? " past" : "")
    hit(g, a.id, at, 18)
  }
  nightBadge(
    g,
    pt(158, angS(model.night) - 10),
    model.items.filter((x) => x.late),
  )
}

/**
 * Şu anki saat: el, şimdi boncuğu, saatin sayısı vurgulu. Saat dilimi bandı (içinde bulunulan saat
 * halkada soluk mor) kaldırıldı: toplantı ya da öneri sanılıyordu (ürün sahibi: "kafa karıştırıyor").
 */
function drawNow(svg: SVGSVGElement, ctx: DialCtx) {
  const { now } = ctx
  const h0 = Math.floor(now / 60) * 60
  const hh = Math.floor(now / 60) % 24
  const nw = group(svg, "kd-in-now")
  nw.textContent = ""
  const a = angS(now)
  const [x1, y1] = pt(60, a)
  const [x2, y2] = pt(IR - 8, a)
  el("line", { class: "in-hand", x1, y1, x2, y2 }, nw)
  const [nx, ny] = pt(IR, a)
  el("circle", { class: "in-now", cx: nx, cy: ny, r: 5.2 }, nw)
  // Ana saatin yerine düşen saat (21 → 09'un yeri) o yazının yerine geçer: iki sayı üst üste binmez.
  let fixed = false
  for (const t of svg.querySelectorAll<SVGTextElement>(".in-hl[data-h]")) {
    const same = Number(t.dataset.h) % 12 === hh % 12
    fixed ||= same
    t.classList.toggle("on", same)
    t.textContent = same ? pad(hh) : (t.dataset.lab ?? "")
  }
  const ch = svg.querySelector<SVGTextElement>("#kd-in-curh")
  if (ch) {
    ch.style.display = fixed ? "none" : ""
    const [cx, cy] = pt(LABEL_R, angS(h0))
    ch.setAttribute("x", String(cx))
    ch.setAttribute("y", String(cy))
    ch.textContent = pad(hh)
  }
}

export const tyro: DialFace = {
  id: "insan",
  vb: 160,
  r: IR,
  workRing: true,
  ownTip: true,
  build,
  draw(svg, ctx) {
    nowGhost(svg, ctx.scrubbing, ctx.real, IR - 10, IR + 10)
    drawArcs(group(svg, "kd-in-arcs"), ctx)
    drawNow(svg, ctx)
    const it = svg.querySelector("#kd-in-time")
    if (it) {
      // Saat · iki nokta (vurgu tonunda, `tyro.css`) · dakika.
      if (!it.querySelector(".in-colon")) {
        it.textContent = ""
        el("tspan", { class: "in-h" }, it)
        el("tspan", { class: "in-colon" }, it).textContent = ":"
        el("tspan", { class: "in-m" }, it)
      }
      const [h, , m] = it.children
      h.textContent = pad(Math.floor(ctx.now / 60) % 24)
      m.textContent = pad(Math.floor(ctx.now % 60))
      // Doğum günü şapkası saatin üstüne biner: saat şapkanın soluna kayar.
      it.setAttribute("x", ctx.special === "birthday" ? "-38" : "0")
    }
    drawWorkRing(svg, ctx, svg.querySelector("#kd-in-arcs"))
  },
  pill: () => 78,
  tipPos: (x, mid) => pt("at" in x ? TYRO_R : IR, angS(mid)),
}
