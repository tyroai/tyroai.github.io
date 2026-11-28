/**
 * Mesai halkası (Klasik, Dijital, Tyro): kadran camının dışına oturan, saat başlarında bölünen
 * çerçeve — her parça bir saat. Dolu parçalar "Yeni sohbet"in logo renklerinde (`ctx.ring`); ucunda
 * camdan mercek: o noktadaki halka renginde daire, üstte yumuşak ışık, içinde yalnız sayı (yüzde).
 * Mesai bitince aynı camda beyaz ✓ (paneldeki mesai simgesiyle aynı); mesai sonrası toplantı
 * sürerken mercek uzantının üstünde toplantının renginde, o toplantıda geçen süreyi gösterir (+dk).
 */
import { angS, arcS, palAt, palRgb, pt } from "../lib/geometry"
import { onWhite, rgbText } from "../lib/palStops"
import { workState } from "../lib/dayModel"
import { el } from "../lib/svg"
import type { DialCtx } from "./types"

export const RING_R = 170
// Dakika: yuvarlak uçlarla birlikte saat başında ~1,3°lik aralık.
const TRIM = 3.1

export function drawWorkRing(svg: SVGSVGElement, ctx: DialCtx, before: Element | null) {
  let g = svg.querySelector<SVGGElement>("#kd-wring")
  if (!ctx.workRing) {
    g?.remove()
    return
  }
  if (!g) {
    g = el("g", { id: "kd-wring", class: "wring" })
    if (before) svg.insertBefore(g, before)
    else svg.appendChild(g)
  }
  g.textContent = ""
  const { model, now, t } = ctx
  const pal = ctx.ring ?? ctx.pal
  const R = RING_R
  const W0 = model.work.start
  const W1 = model.work.end
  const span = W1 - W0
  const { pc, done } = workState(model, now)
  const defsNode = el("defs", {}, g)
  // Merceğin camı: dolgunun üstünde sol üstten yumuşak ışık (su damlası değil; mesai simgesinin ışığı).
  const hl = el(
    "radialGradient",
    { id: "kd-wl-hl", cx: 0.35, cy: 0.2, r: 0.85, fx: 0.35, fy: 0.2 },
    defsNode,
  )
  el("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0.45 }, hl)
  el("stop", { offset: 0.55, "stop-color": "#fff", "stop-opacity": 0 }, hl)
  // ✓ dairesinin zemini: halkanın üç rengi çapraz (vizyon prototipi; paneldeki ✓ ile aynı).
  const ck = el("linearGradient", { id: "kd-wl-ck", x1: 0, y1: 0, x2: 1, y2: 1 }, defsNode)
  pal.forEach((c, i) =>
    el(
      "stop",
      { offset: i / Math.max(1, pal.length - 1), "stop-color": `rgb(${c.join(",")})` },
      ck,
    ),
  )
  const glass = (b: Element, x: number, y: number, r: number) => {
    el("circle", { class: "wr-l-c", cx: x, cy: y, r }, b)
    el("circle", { class: "wr-l-hl", cx: x, cy: y, r: r - 0.8, fill: "url(#kd-wl-hl)" }, b)
  }
  const end = Math.max(W0, Math.min(W1, now))
  const cuts = [W0]
  for (let h = Math.ceil(W0 / 60) * 60; h < W1; h += 60) if (h > W0) cuts.push(h)
  cuts.push(W1)
  const grad = (id: string, m1: number, m2: number) => {
    const [x1, y1] = pt(R, angS(m1))
    const [x2, y2] = pt(R, angS(m2))
    const lg = el(
      "linearGradient",
      { id, gradientUnits: "userSpaceOnUse", x1, y1, x2, y2 },
      defsNode,
    )
    el("stop", { offset: 0, "stop-color": palAt(pal, (m1 - W0) / span) }, lg)
    el("stop", { offset: 1, "stop-color": palAt(pal, (m2 - W0) / span) }, lg)
    return `url(#${id})`
  }
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i] + (i ? TRIM : 0)
    const b = cuts[i + 1] - (i < cuts.length - 2 ? TRIM : 0)
    el("path", { class: "wr-edge2", d: arcS(R, a, b) }, g)
    el("path", { class: "wr-seg", d: arcS(R, a, b) }, g)
    const fe = Math.min(b, end)
    if (fe > a + 0.5)
      el("path", { class: "wr-on", d: arcS(R, a, fe), stroke: grad(`kd-wsg${i}`, a, fe) }, g)
  }
  const afters = model.items.filter((x) => x.after && !x.late)
  const extEnd = Math.min(model.night, Math.max(0, ...afters.map((x) => x.end)))
  if (extEnd > W1)
    el("path", { class: `wr-ext${now > W1 ? " on" : ""}`, d: arcS(R, W1 + 5, extEnd) }, g)
  if (now <= W0) return
  const cur = now > W1 && afters.find((x) => Math.max(x.start, W1) <= now && now < x.end)
  if (cur) {
    const ov = Math.max(1, Math.round(now - Math.max(cur.start, W1)))
    const [ox, oy] = pt(R, angS(now))
    const b = el("g", { class: "wr-lens over" }, g)
    glass(b, ox, oy, 13)
    el("text", { class: "wr-l-n", x: ox, y: oy - 1.1 }, b).textContent =
      ov < 60 ? `+${ov}` : `+${(Math.round(ov / 6) / 10).toLocaleString(ctx.locale)}`
    el("text", { class: "wr-l-p", x: ox, y: oy + 5.8 }, b).textContent = t(
      ov < 60 ? "kadran.unit.min" : "kadran.unit.hour",
    )
    return
  }
  const [x, y] = pt(R, angS(end))
  // Merceğin dolgusu altındaki halkanın rengi; beyaz yazı okunsun diye gerekirse bir tık koyu.
  const fill = rgbText(onWhite(palRgb(pal, (end - W0) / span)))
  const b = el("g", { class: `wr-lens${done ? " done" : ""}`, style: `--c:${fill}` }, g)
  if (done) {
    glass(b, x, y, 12)
    // Paneldeki mesai simgesinin ✓'si (Hugeicons Tick02, 24'lük çerçevede 14).
    el(
      "path",
      {
        class: "wr-l-ok",
        d: "M5 14L8.5 17.5L19 6.5",
        transform: `translate(${x - 7} ${y - 7}) scale(${14 / 24})`,
      },
      b,
    )
    return
  }
  // Mercek iç kenarı (170-13=157) TYRO boncuklarının (≤155,3) dışında kalır.
  glass(b, x, y, 13)
  // Yalnız sayı (ürün sahibi: yüzde işareti yok); dairenin ortasında.
  el("text", { class: "wr-l-n", x, y: y + 0.5 }, b).textContent = String(Math.round(pc))
}
