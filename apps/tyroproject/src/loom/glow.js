// Dokumanın üstündeki ışık: parlayan proje, önizleme, uçan ve elde tutulan iplik, imleç, eksen, bitiş tahmini.
import { FIRST, NOW, PROJECT, at } from "../state/index.js"
import { fade } from "./tones.js"
import { dye } from "./paint.js"
import { strand, threads, yOf } from "./yarn.js"

/** Elde ya da yolda: iplik kumaştan kalkar, gölgesi büyür */
function lifted(e, s, st, high) {
  const { g, pal } = e
  for (const [d, wide, al] of [[high, 7, 0.05], [high * 0.8, 3.5, 0.09], [high * 0.55, 1, 0.14]]) { g.save(); g.translate(d * 0.35, d); g.lineWidth = st.width + wide; g.strokeStyle = fade(pal.shade, al * (pal.dark ? 2.6 : 1)); g.stroke(st.path); g.restore() }
  halo(e, st.path, st.width + 7, 0.34)
  dye(g, e.yarns.get(s.pr), st)
}
function halo(e, path, width, al) {
  const { g, pal } = e
  g.save(); if (pal.dark) g.globalCompositeOperation = "lighter"
  g.lineCap = "butt"; g.lineJoin = "round"
  for (const [k, q] of [[1, 0.22], [0.62, 0.3], [0.3, 0.4]]) { g.lineWidth = width * k; g.strokeStyle = fade(pal.hi, al * q * (pal.dark ? 0.8 : 1.6)); g.stroke(path) }
  g.restore()
}
/** Bir parçanın ekrandaki tel demeti: ys hafta merkezleri */
function bundle(e, { ys, wx, pct }) {
  const h = pct * e.k, m = threads(h), px = e.px, out = new Path2D()
  for (let t = 0; t < m; t++) {
    const o = ((t + 0.5) / m - 0.5) * h; let x = e.x(wx + 0.5)
    out.moveTo(x - px / 2, ys[0] + o); out.lineTo(x, ys[0] + o)
    for (let j = 1; j < ys.length; j++) { out.bezierCurveTo(x + px * 0.46, ys[j - 1] + o, x + px * 0.54, ys[j] + o, x + px, ys[j] + o); x += px }
    out.lineTo(x + px / 2, ys[ys.length - 1] + o)
  }
  return { path: out, width: (h / m) * 0.86, h }
}
const spine = (e, ys, wx) => { const p = new Path2D(); let x = e.x(wx + 0.5); p.moveTo(x - e.px / 2, ys[0]); p.lineTo(x, ys[0]); for (let j = 1; j < ys.length; j++) { p.bezierCurveTo(x + e.px * 0.46, ys[j - 1], x + e.px * 0.54, ys[j], x + e.px, ys[j]); x += e.px } p.lineTo(x + e.px / 2, ys[ys.length - 1]); return p }

export function afterglow(e, { a, b, nx, top, low, open }) {
  const { g, pal, body, mark, w } = e
  g.save(); g.beginPath(); g.rect(e.box.left, 0, w, e.h); g.clip()
  // Üstüne gelinen ya da seçili proje: ışık ipliğin boyunca yürür
  const lit = mark.pr ?? mark.hover?.pr
  g.save(); g.beginPath(); g.rect(Math.max(nx, e.box.left), 0, w, e.h); g.clip()
  if (lit && !mark.preview) for (const s of body.strands) if (s.pr === lit && !s.held && !s.fly && s.w < b && s.w + s.n > Math.max(a, NOW)) {
    const j0 = Math.max(0, Math.ceil(Math.max(a, 0)) - s.w), ys = []
    for (let j = j0; j < s.n; j++) ys.push(yOf(e, s, j))
    if (!ys.length) continue
    halo(e, spine(e, ys, s.w + j0), s.pct * e.k + 9, mark.pr ? 0.5 : 0.3)
    const st = strand(e, s, Math.max(a, 0), b, true)
    if (st) dye(g, e.yarns.get(s.pr), st, { dash: s.p ? null : [9, 3.5] })
  }
  g.restore()
  if (!mark.preview && !mark.held && !mark.orb) labels(e, a, b)
  if (mark.beat) beat(e, mark.beat, top, low)
  if (mark.preview) preview(e, mark.preview)
  // Yoldaki iplikler
  for (const s of body.strands) if (s.fly) { const st = strand(e, s, s.w - 60, s.w + 90, true); if (st) lifted(e, s, st, 5 + 13 * Math.sin(Math.PI * Math.min(1, s.fly.t))) }
  if (mark.held) held(e, mark.held)
  if (mark.cursor) cursor(e, mark.cursor)
  // Kürenin izi
  const tr = mark.trail
  if (tr.length > 2) { g.lineCap = "round"; for (let i = 2; i < tr.length; i++) { g.strokeStyle = fade(pal.dark ? pal.hi : pal.light, 0.75 * (i / tr.length) ** 2); g.lineWidth = 0.6 + 2.2 * (i / tr.length); g.beginPath(); g.moveTo(tr[i - 1][0], tr[i - 1][1]); g.lineTo(tr[i][0], tr[i][1]); g.stroke() } }
  // Sağ kenar: iplikler ışığa karışır. Kayan dizilişte üst ve alt da
  g.globalCompositeOperation = "destination-out"
  if (e.syMax) for (const [y0, y1, on] of [[low + 2, low - 34, e.sy < e.syMax - 1], [top - 2, top + 26, e.sy > 1]]) if (on) { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, "rgb(0 0 0 / 1)"); q.addColorStop(1, "rgb(0 0 0 / 0)"); g.fillStyle = q; g.fillRect(0, Math.min(y0, y1), w, Math.abs(y1 - y0)) }
  const f = g.createLinearGradient(w - 54, 0, w, 0); f.addColorStop(0, "rgb(0 0 0 / 0)"); f.addColorStop(1, "rgb(0 0 0 / 1)"); g.fillStyle = f; g.fillRect(w - 54, top - 20, 54, low - top + 60)
  g.restore()
  // Sol kenar: adların altına hiçbir şey sızmaz
  const xe = nx > e.box.left - 14 ? e.box.left - 22 : e.box.left - 8, k = g.createLinearGradient(xe, 0, xe + 18, 0)
  g.save(); g.globalCompositeOperation = "destination-out"; k.addColorStop(0, "rgb(0 0 0 / 1)"); k.addColorStop(nx > e.box.left - 14 ? 0.4 : 1, "rgb(0 0 0 / 0)"); g.fillStyle = k; g.fillRect(0, 0, xe + 18, e.h); g.restore()
  axis(e, a, b, nx, top, open)
}
/** İpliğe dikilmiş küçük etiket: proje adı. Uzakta proje başına bir tane, yakında satır başına */
function labels(e, a, b) {
  const { g, pal, body, mark } = e, near = e.view.zoom === "hafta" || e.body.order.length < 14, seen = new Set(), put = [...(e.tags ?? [])]
  if (e.reveal < 1 || e.kg !== e.k) return
  for (const s of [...body.strands].filter((x) => x.p && !x.fly && x.w < b && x.w + x.n > Math.max(a, 0) && e.Yg.has(x.row)).sort((x, y) => y.pct * y.n - x.pct * x.n)) {
    const key = near ? `${s.row}|${s.pr}` : s.pr, h = s.pct * e.k
    if (seen.has(key) || (near && h < 8) || (mark.pr && mark.pr !== s.pr) || e.A.get(s.row) < 0.5) continue
    g.font = `600 ${near ? 9.5 : 9}px "Onest Variable", sans-serif`
    const text = PROJECT.get(s.pr).name, tw = g.measureText(text).width + 12, from = Math.max(e.x(s.w), e.x(NOW) + 14, e.box.left), to = Math.min(e.x(s.w + s.n), e.w - 50)
    if (to - from < tw + 12) continue
    const x = from + Math.min((to - from - tw) / 2, near ? 26 : 60), j = Math.min(s.n - 1, Math.max(0, Math.floor(e.weekf(x + tw / 2)) - s.w)), y = yOf(e, s, j), hh = Math.min(7.5, Math.max(6, h / 2 - 1))
    // Kaydırılan listede etiket, kumaşın söndüğü kenarda asılı kalmaz
    if (y > e.h - e.box.bottom - (e.syMax ? 14 : -8) || (e.sy > 0 && y < e.box.top + 8)) continue
    if (put.some((q) => Math.abs(q[1] - y) < 13 && x < q[2] + 6 && x + tw > q[0] - 6)) continue
    seen.add(key); put.push([x, y, x + tw])
    g.globalAlpha = e.dim.get(s.pr) * e.A.get(s.row)
    g.save(); g.shadowColor = fade(pal.shade, pal.dark ? 0.7 : 0.3); g.shadowBlur = 3 * e.dpr; g.shadowOffsetX = 0.6 * e.dpr; g.shadowOffsetY = 1.4 * e.dpr; g.fillStyle = fade(pal.linenHi); g.beginPath(); g.roundRect(x, y - hh, tw, hh * 2, 2); g.fill(); g.restore()
    g.strokeStyle = e.yarns.get(s.pr).base; g.lineWidth = 1; for (const q of [x + 2.5, x + tw - 2.5]) { g.beginPath(); for (let d = -hh + 2; d < hh - 1; d += 3.2) { g.moveTo(q - 1, y + d); g.lineTo(q + 1, y + d + 1.2) } g.stroke() }
    g.fillStyle = fade(pal.ink, 0.92); g.textBaseline = "middle"; g.fillText(text, x + 6, y + 0.5); g.globalAlpha = 1
  }
}
/** Tarak: bütün kabarmalar inince bugünden geleceğe yürüyen ışık */
function beat(e, { x, v }, top, low) {
  const { g, pal } = e, l = g.createLinearGradient(x - 190, 0, x + 16, 0)
  l.addColorStop(0, fade(pal.hi, 0)); l.addColorStop(0.86, fade(pal.hi, (pal.dark ? 0.2 : 0.5) * v)); l.addColorStop(0.93, fade(pal.dark ? pal.hi : pal.light, 0.5 * v)); l.addColorStop(1, fade(pal.hi, 0))
  g.save(); if (pal.dark) g.globalCompositeOperation = "lighter"; g.fillStyle = l
  for (const [y, hh, al] of [[top, 14, 0.35], [top + 14, low - top - 40, 1], [low - 26, 14, 0.35]]) { g.globalAlpha = al; g.fillRect(x - 190, y, 206, hh) }
  g.restore()
}
/** Devralanın satırı: adından ipliğin konacağı yere yürüyen ince ışık. Kabarma satırı itse de göz adı kaybetmez */
function lead(e, row, w1, y1) {
  const { g, pal } = e, w0 = Math.max(FIRST, Math.ceil(e.cam.t0)), ys = []
  for (let w = w0; w < w1; w++) ys.push(e.yc(row, at(w)))
  if (!ys.length) return
  const x0 = e.box.left, x1 = e.x(w1), l = g.createLinearGradient(x0, 0, x1, 0), p = spine(e, [...ys, y1], w0)
  l.addColorStop(0, fade(pal.core, 0.95)); l.addColorStop(0.5, fade(pal.core, 0.5)); l.addColorStop(1, fade(pal.core, 0.85))
  halo(e, p, 11, 0.5)
  g.save(); g.beginPath(); g.rect(x0, 0, Math.max(0, x1 - x0), e.h); g.clip(); g.lineWidth = 1.5; g.strokeStyle = l; g.stroke(p); g.restore()
}
/** Dengele önizlemesi: ipliğin gideceği yer ışıktan, yolu noktalı */
function preview(e, pv) {
  const { g, pal } = e
  for (const m of pv.ghosts) {
    const src = e.body.strands.find((s) => s.row === m.row0 && s.pr === m.pr && s.k === m.k && s.skill === m.skill && s.w <= m.w0 && s.w + s.n >= m.w0 + m.n)
    const i0 = m.w0, ya = [], yb = []
    for (let j = 0; j < m.n; j++) { if (src) ya.push(yOf(e, src, i0 + j - src.w)); yb.push(e.yc(m.row1, at(m.w1 + j)) + m.off[j] * e.k) }
    if (src) { halo(e, spine(e, ya, i0), m.pct * e.k + 10, 0.55); const st = bundle(e, { ys: ya, wx: i0, pct: m.pct }); g.globalAlpha = 0.95; dye(g, e.yarns.get(m.pr), st); g.globalAlpha = 1 }
    const y0 = src ? ya[ya.length >> 1] : yb[0], y1 = yb[yb.length >> 1], x0 = e.x(i0 + m.n / 2), x1 = e.x(m.w1 + m.n / 2), bow = Math.min(64, 18 + Math.abs(y1 - y0) * 0.16)
    g.save(); g.lineCap = "round"; g.setLineDash([0.5, 5.5]); g.lineDashOffset = -e.clock * 0.012; g.lineWidth = 2.4; g.strokeStyle = fade(pal.core, 0.9); g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(x0 + bow, y0 + (y1 - y0) * 0.25, x1 + bow, y1 - (y1 - y0) * 0.25, x1, y1); g.stroke(); g.restore()
    if (m.row1 !== m.row0) lead(e, m.row1, m.w1, yb[0])
    const sp = spine(e, yb, m.w1), gh = bundle(e, { ys: yb, wx: m.w1, pct: m.pct })
    halo(e, sp, m.pct * e.k + 12, 0.7)
    g.save(); g.globalAlpha = 0.5; dye(g, e.yarns.get(m.pr), gh, { hi: 0.6 }); g.restore()
    g.save(); g.lineWidth = 1.2; g.setLineDash([4, 3]); g.strokeStyle = fade(pal.core, 0.95); const hh = (m.pct * e.k) / 2 + 2.5; g.beginPath(); g.roundRect(e.x(m.w1), Math.min(...yb) - hh, e.px * m.n, Math.max(...yb) - Math.min(...yb) + 2 * hh, 4); g.stroke(); g.restore()
  }
}
/** Elde: iplik imleçte, konacağı yer satırda ışıktan bir oyuk */
function held(e, m) {
  const { g, pal, body } = e
  for (const r of m.free ?? []) { const q = e.rect(r, m.w, m.w + m.n - 1); if (q) { g.save(); if (pal.dark) g.globalCompositeOperation = "lighter"; g.fillStyle = fade(pal.hi, r === m.row ? 0 : pal.dark ? 0.13 : 0.3); g.beginPath(); g.roundRect(q.left, q.top + 1, q.width, q.height - 2, 5); g.fill(); g.restore() } }
  const s = body.strands.find((x) => x.held), h = m.pct * e.k
  if (s) { const ys = Array.from({ length: m.n }, (_, j) => yOf(e, s, m.w + j - s.w)), st = bundle(e, { ys, wx: m.w, pct: m.pct }); halo(e, spine(e, ys, m.w), m.pct * e.k + 10, 0.6); g.save(); g.globalAlpha = 0.32; dye(g, e.yarns.get(m.pr), st, { hi: 0 }); g.restore() }
  lifted(e, m, bundle(e, { ys: m.ys, wx: m.wx, pct: m.pct }), 17)
}
/** Klavye imleci */
function cursor(e, c) {
  const s = c.seg && e.body.strands.find((x) => x.id === c.seg), i = at(c.w), y = s ? yOf(e, s, c.w - s.w) : e.yc(c.row, i), hh = s ? (s.pct * e.k) / 2 + 3 : Math.max(5, e.pitch(c.row) / 2 - 1)
  const { g, pal } = e
  g.lineWidth = 2; g.strokeStyle = fade(pal.core); g.beginPath(); g.roundRect(e.x(c.w) - 1, y - hh, e.px + 2, hh * 2, 5); g.stroke()
}
/** Eksen ve seçili projenin bitiş tahmini: P50 ile P90 arası ışık, söz verilen gün çentik */
function axis(e, a, b, nx, top, open) {
  const { g, pal, w, box, mark } = e, y = box.top - 30
  g.save(); g.globalAlpha = open; g.textBaseline = "middle"
  const f = mark.finish
  if (f && !mark.preview) {
    const x0 = e.x(f.p50 / 7), x1 = Math.max(x0 + 5, e.x(f.p90 / 7)), xe = e.x(f.end / 7)
    const l = g.createLinearGradient(x0 - 26, 0, x1 + 40, 0); l.addColorStop(0, fade(pal.hi, 0)); l.addColorStop(0.3, fade(pal.light, 0.75)); l.addColorStop(0.6, fade(pal.hi, 0.7)); l.addColorStop(1, fade(pal.hi, 0)); g.fillStyle = l; g.beginPath(); g.roundRect(x0 - 26, y + 12, x1 - x0 + 66, 9, 4.5); g.fill()
    for (const t of f.stones) { const x = e.x(t.d / 7), r = 3.6; if (x < box.left || x > w - 6) continue; g.save(); g.translate(x, y + 16.5); g.rotate(Math.PI / 4); g.fillStyle = fade(t.done ? pal.ink4 : pal.ink); g.fillRect(-r, -r, 2 * r, 2 * r); g.restore() }
    if (xe > box.left) { g.fillStyle = fade(pal.ink); g.fillRect(xe - 1, y + 9, 2, 15) }
  }
  for (const m of e.ticks(a, b)) {
    const x = e.x(m.w) + 6
    g.font = `${m.bold ? 600 : 460} 11.5px "Onest Variable", sans-serif`
    const wide = g.measureText(m.label).width
    if (x < box.left - 2 || x + wide > w - 12 || (x < nx + 23 && x + wide > nx - 21)) continue
    g.fillStyle = fade(m.bold ? pal.ink : pal.ink3); g.fillText(m.label, x, y)
  }
  g.restore()
}
