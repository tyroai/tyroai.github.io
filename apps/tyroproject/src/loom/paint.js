// Tezgâhın çizimi, alttan üste: ışık · kumaşın gölgesi ve keteni · alttan geçen iplikler · satırlar · dokuma · üstten geçenler.
import { FIRST, LAST, NOW, TEAM, WEEKS, at } from "../state/index.js"
import { fade, gapTile, weaveTile } from "./tones.js"
import { bare, crossing, selvedge, strand, trace } from "./yarn.js"
import { afterglow } from "./glow.js"

const BASE = 20 // satırın kendi teli başına yüzde
const poly = (top, low) => { const p = trace(top); const back = [...low].reverse(); p.lineTo(back[0][0], back[0][1]); for (const [x, y] of back) p.lineTo(x, y); p.closePath(); return p }
const vis = (e) => [Math.max(FIRST, Math.floor(e.cam.t0) - 1), Math.min(LAST + 1, Math.ceil(e.cam.t0 + e.cam.span) + 1)]

/** Bir ipliği boya: gölgeli alt, gövde, üstte bükümlü ışık */
export function dye(g, y, st, { hi = 1, dash } = {}) {
  g.lineCap = "butt"; g.lineJoin = "round"
  if (dash) g.setLineDash(dash)
  g.lineWidth = st.width; g.strokeStyle = y.lo; g.stroke(st.path)
  g.save(); g.translate(0, -st.width * 0.1); g.lineWidth = st.width * 0.74; g.strokeStyle = y.base; g.stroke(st.path); g.restore()
  if (hi && st.width > 1) {
    g.save(); g.translate(0, -st.width * 0.24); g.strokeStyle = y.hi; g.lineWidth = Math.max(0.5, st.width * 0.26); const al = g.globalAlpha
    g.globalAlpha = al * 0.42 * hi; g.stroke(st.path)
    if (!dash) { g.setLineDash([st.width * 1.15, st.width * 0.95]); g.globalAlpha = al * 0.5 * hi; g.stroke(st.path) }
    g.restore()
  }
  if (dash) g.setLineDash([])
}

export function paint(e) {
  const { g, w, h, dpr, pal, body, box } = e, [a, b] = vis(e), nx = e.x(NOW), rows = body.order, open = 1 - (1 - e.reveal) ** 3
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
  const top = box.top - 14, low = h - box.bottom + 16
  light(e, nx, top, low, open)
  heat(e, a, b, open)
  months(e, a, b, top, low)

  const alive = body.strands.filter((s) => !s.held && !s.fly && s.w < b && s.w + s.n > a && e.A.get(s.row) > 0.02), hops = e.hops.filter((x) => e.A.has(x.a.row) && e.A.has(x.b.row) && !x.a.fly && !x.b.fly && !x.a.held && !x.b.held && x.w > a - 1 && x.b.w < b + 1).map((x) => ({ ...x, pts: crossing(e, x) }))
  // Perde: şimdiden dışa doğru bir kez açılır
  const xl = box.left - 14, x0 = nx - (nx - xl) * open
  g.save(); g.beginPath(); g.rect(Math.max(xl, x0), top - 60, nx + (w - nx) * open + 2 - Math.max(xl, x0), low - top + 100); g.clip()
  if (e.syMax) { g.beginPath(); g.rect(0, top, w, low - top); g.clip() }

  const cloth = nx > box.left - 14 && a <= 0 ? poly(selvedge(e, -1, a), selvedge(e, 1, a)) : null
  if (cloth) ground(e, cloth)
  if (cloth) { fringe(e); stripes(e, cloth, a) }
  for (const x of hops) under(e, x)
  weft(e, nx, top, low, false)

  // Gelecek: tel tel
  g.save(); g.beginPath(); g.rect(Math.max(nx, box.left), 0, w, h); g.clip()
  const warp = new Path2D()
  for (const r of rows) { const base = TEAM[r]?.base; if (base) { const n = Math.max(2, Math.round(base / BASE)); for (let t = 0; t < n; t++) bare(e, r, (t + 0.5) / n - 0.5, base, Math.max(a, 0), b, warp) } }
  g.lineWidth = 0.9; g.strokeStyle = fade(pal.warp, pal.dark ? 0.85 : 0.8); g.stroke(warp)
  gaps(e, a, b)
  const loose = alive.filter((s) => s.w + s.n > 0).map((s) => ({ s, st: strand(e, s, Math.max(a, 0), b, true) })).filter((x) => x.st)
  // Gölge: önce hepsi düşer, sonra iplikler
  for (const [dx, dy, wide, al] of [[1.6, 5, 3.2, 0.06], [0.8, 2.6, 1.2, 0.12]]) { g.save(); g.translate(dx, dy); g.strokeStyle = fade(pal.shade, al * (pal.dark ? 3 : 1)); for (const { s, st } of loose) { g.globalAlpha = e.dim.get(s.pr) * e.A.get(s.row); g.lineWidth = st.width + wide; g.stroke(st.path) } g.restore() }
  for (const { s, st } of loose) { g.globalAlpha = e.dim.get(s.pr) * e.A.get(s.row); dye(g, e.yarns.get(s.pr), st, { dash: s.p ? null : [9, 3.5] }) }
  g.globalAlpha = 1; g.restore()

  // Geçmiş: aynı renkler, dokunmuş
  if (cloth) {
    g.save(); g.clip(cloth)
    for (const s of alive) if (s.w < 1) { const st = strand(e, s, a, 0, false); if (st) { g.globalAlpha = (0.25 + 0.75 * e.dim.get(s.pr)) * (0.15 + 0.85 * e.A.get(s.row)); g.lineWidth = st.width; g.lineCap = "butt"; g.strokeStyle = e.yarns.get(s.pr).base; g.stroke(st.path) } }
    g.globalAlpha = 1
    gaps(e, a, 0)
    g.fillStyle = weaveTile(g, pal, dpr); g.fill(cloth)
    picks(e, a, top, low, nx)
    g.restore()
  }
  for (const x of hops) over(e, x)
  weft(e, nx, top, low, true)
  g.restore()
  afterglow(e, { a, b, nx, top, low, open })
}

/** Kürenin ışığı: bugünden geleceğe düşer, uçta dağılır */
function light(e, nx, top, low, open) {
  const { g, w, pal } = e, x0 = Math.max(nx, e.box.left - 60), len = Math.max(260, (w - nx) * 0.72)
  if (nx > w) return
  g.save(); g.globalAlpha = open
  const l = g.createLinearGradient(x0, 0, x0 + len, 0)
  for (const [t, v] of pal.dark ? [[0, 0.3], [0.12, 0.16], [0.4, 0.06], [1, 0]] : [[0, 0.5], [0.12, 0.3], [0.4, 0.12], [1, 0]]) l.addColorStop(t, fade(pal.hi, v))
  g.beginPath(); g.rect(x0, top - 6, len, low - top + 46); g.clip()
  g.fillStyle = l; g.fillRect(x0, top - 6, len, low - top + 46)
  // Üstte ve altta yumuşak kenar
  g.globalCompositeOperation = "destination-out"
  for (const [y0, y1] of [[top - 6, top + 70], [low + 40, low - 60]]) { const f = g.createLinearGradient(0, y0, 0, y1); f.addColorStop(0, "rgb(0 0 0 / 1)"); f.addColorStop(1, "rgb(0 0 0 / 0)"); g.fillStyle = f; g.fillRect(x0, Math.min(y0, y1), len, Math.abs(y1 - y0)) }
  g.restore()
}
/** Kabarmanın ısısı: satır boyunca, gerilen tellerin arasından sızan kor */
function heat(e, a, b, open) {
  const { g, pal, body } = e
  g.save(); if (pal.dark) g.globalCompositeOperation = "lighter"
  g.lineCap = "round"; g.lineJoin = "round"
  for (const r of body.order) {
    let run = []
    const flush = () => {
      if (!run.length) return
      const top = Math.max(...run.map((i) => body.H[r * WEEKS + i])), past = run[run.length - 1] + FIRST < 0, q = Math.min(1, 0.3 + top / 60) * (past ? 0.35 : 1) * (e.mark.pr ? 0.45 : 1) * open * (e.A.get(r) ?? 1), path = new Path2D(), y = (i) => e.yc(r, i)
      let x = e.x(run[0] + FIRST + 0.5)
      path.moveTo(x - e.px * 0.12, y(run[0])); path.lineTo(x, y(run[0]))
      for (let n = 1; n < run.length; n++) { path.bezierCurveTo(x + e.px / 2, y(run[n - 1]), x + e.px / 2, y(run[n]), x + e.px, y(run[n])); x += e.px }
      path.lineTo(x + e.px * 0.12, y(run[run.length - 1]))
      const h = (100 + top) * e.k, far = 6000 // bulanık gölge: çizginin kendisi ekran dışında, yalnız ışığı düşer
      g.strokeStyle = "#000"; g.shadowOffsetX = far * e.dpr
      for (const [k, d, blur, al] of [[h > 46 ? 0.7 : 1, 12, Math.max(26, h * 0.6), 0.42], [h > 46 ? 0.7 : 0.92, 2, Math.max(9, h * 0.28), 0.5], [0.42, 0, Math.max(5, h * 0.12), 0.5]]) { g.lineWidth = h * k + d; g.shadowBlur = blur * e.dpr; g.shadowColor = fade(pal.heat, al * q * (pal.dark ? 0.52 : 0.85)); g.save(); g.translate(-far, 0); g.stroke(path); g.restore() }
      g.shadowColor = "transparent"
      run = []
    }
    for (let i = Math.max(0, at(a)); i < Math.min(WEEKS, at(b)); i++) { if (body.H[r * WEEKS + i] < 1) flush(); else run.push(i) }
    flush()
  }
  g.restore()
}
function months(e, a, b, top, low) {
  const { g, pal, w } = e
  g.lineWidth = 1
  for (const m of e.ticks(a, b)) { const x = Math.round(e.x(m.w)) + 0.5; if (x < e.x(NOW) + 4 || x > w - 4) continue; const l = g.createLinearGradient(0, top - 4, 0, low); l.addColorStop(0, fade(pal.ink, m.bold ? 0.2 : 0.11)); l.addColorStop(1, fade(pal.ink, 0.02)); g.strokeStyle = l; g.beginPath(); g.moveTo(x, top - 4); g.lineTo(x, low); g.stroke() }
}
/** Keten zemin: kâğıdın üstünde duran, kalınlığı olan kumaş */
function ground(e, cloth) {
  const { g, pal } = e
  g.save()
  g.shadowColor = fade(pal.shade, pal.dark ? 0.8 : 0.3); g.shadowBlur = 26 * e.dpr; g.shadowOffsetX = 4 * e.dpr; g.shadowOffsetY = 13 * e.dpr; g.fillStyle = fade(pal.linen); g.fill(cloth)
  g.shadowBlur = 4 * e.dpr; g.shadowOffsetX = e.dpr; g.shadowOffsetY = 2 * e.dpr; g.fill(cloth)
  g.restore()
}
/** Kumaşın başı: ilk haftada saçak */
function fringe(e) {
  const { g, pal, body } = e, x = e.x(FIRST), first = body.order[0], last = body.order[body.order.length - 1]
  if (x < e.box.left - 6) return
  const y0 = e.yc(first, 0) - e.pitch(first) / 2, y1 = e.yc(last, 0) + e.pitch(last) / 2
  g.lineCap = "round"
  for (const [dx, dy, c, wd] of [[1, 2, fade(pal.shade, 0.16), 1.6], [0, 0, fade(pal.linenLo), 1.3], [0, -0.4, fade(pal.linenHi), 0.6]]) {
    g.strokeStyle = c; g.lineWidth = wd; g.beginPath()
    for (let y = y0 + 2, i = 0; y < y1; y += 4.2, i++) { const k = Math.sin(i * 12.9) * 1.6, l = 8 + Math.sin(i * 7.3) * 2; g.moveTo(x + 1 + dx, y + dy); g.quadraticCurveTo(x - l * 0.5 + dx, y + k * 0.3 + dy, x - l + dx, y + k + dy) }
    g.stroke()
  }
}
/** Her kişinin payı kumaşta açık bir şerit: boş kalan zaman boyasız ketendir */
function stripes(e, cloth, a) {
  const { g, pal, body } = e
  g.save(); g.clip(cloth); g.lineCap = "butt"
  for (const r of body.order) { const t = TEAM[r]; if (!t) continue; const p = new Path2D(), x0 = e.x(Math.max(a, FIRST)), i0 = at(Math.max(a, FIRST)); p.moveTo(x0, e.yc(r, i0)); for (let i = i0; i <= at(0); i++) p.lineTo(e.x(i + FIRST + 0.5), e.yc(r, i)); g.lineWidth = t.base * e.k + 3; g.strokeStyle = fade(pal.linenHi, pal.dark ? 0.55 : 0.8); g.stroke(p) }
  g.restore()
}
/** Kumaşın ayrıntısı: ay atkıları, dokuma ağzı ve sola sarılan silindir */
function picks(e, a, top, low, nx) {
  const { g, pal, box } = e
  for (const m of e.ticks(a, 1)) { const x = e.x(m.w); if (x > nx) continue; g.fillStyle = fade(pal.linenLo, 0.55); g.fillRect(x - 0.7, top - 30, 1.4, low - top + 60); g.fillStyle = fade(pal.linenHi, 0.6); g.fillRect(x + 0.7, top - 30, 0.8, low - top + 60) }
  // Ağız: son atkılar daha sıkışık, ışığı alıyor
  const m = g.createLinearGradient(nx - 46, 0, nx, 0); m.addColorStop(0, fade(pal.hi, 0)); m.addColorStop(0.8, fade(pal.hi, pal.dark ? 0.2 : 0.3)); m.addColorStop(1, fade(pal.shade, 0.25)); g.fillStyle = m; g.fillRect(nx - 46, top - 40, 46, low - top + 80)
  if (e.x(FIRST) < box.left - 2) { const x = box.left - 14, l = g.createLinearGradient(x, 0, x + 40, 0); for (const [t, c] of [[0, fade(pal.shade, pal.dark ? 0.8 : 0.5)], [0.14, fade(pal.shade, 0.24)], [0.34, `rgb(255 255 255 / ${pal.dark ? 0.12 : 0.5})`], [0.66, "rgb(255 255 255 / 0)"], [0.72, fade(pal.shade, 0)], [0.8, fade(pal.shade, pal.dark ? 0.34 : 0.17)], [1, fade(pal.shade, 0)]]) l.addColorStop(t, c); g.fillStyle = l; g.fillRect(x, top - 40, 40, low - top + 80) }
}
/** İzin: satır boşalır, yerini tarama alır */
function gaps(e, a, b) {
  const { g, pal, body } = e
  for (const r of body.order) for (let i = Math.max(0, at(a)); i < Math.min(WEEKS, at(b)); i++) {
    const c = r * WEEKS + i, v = body.away[c]
    if (!v) continue
    const x = e.x(i + FIRST), hh = Math.max(3, v * e.k), y = e.yc(r, i) + body.awayOff[c] * e.k
    g.globalAlpha = e.A.get(r) * (i + FIRST < 0 ? 0.55 : 1); g.fillStyle = gapTile(g, pal, e.dpr); g.fillRect(x, y - hh / 2, e.px + 0.5, hh)
  }
  g.globalAlpha = 1
}
const hopWidth = (e, x) => ((e.mark.pr ?? e.mark.hover?.pr) === x.pr ? 2.6 : 1.7)
const tint = (e, x) => e.dim.get(x.pr) * Math.min(e.A.get(x.a.row), e.A.get(x.b.row))
function rope(e, path, x, al) {
  const { g, pal } = e, y = e.yarns.get(x.pr), wd = hopWidth(e, x)
  g.lineCap = "butt"; g.globalAlpha = al
  g.save(); g.translate(2, 3); g.strokeStyle = fade(pal.shade, pal.dark ? 0.4 : 0.13); g.lineWidth = wd + 1.6; g.stroke(path); g.restore()
  dye(g, y, { path, width: wd }); g.globalAlpha = 1
}
const under = (e, x) => rope(e, x.path = trace(x.pts), x, tint(e, x) * (x.w <= 0 ? 0.5 : 0.62))
/** Üstünden geçtiği satırlarda iplik yeniden çizilir: bir alttan, bir üstten */
function over(e, x) {
  const ra = e.rank.get(x.a.row), rb = e.rank.get(x.b.row)
  if (ra == null || rb == null) return
  const lo = Math.min(ra, rb), hi = Math.max(ra, rb), i = Math.min(WEEKS - 1, Math.max(0, at(x.w)))
  for (let q = lo + 1; q < hi; q++) {
    if ((q + x.q) % 2) continue
    const r = e.body.order[q], y = e.yc(r, i), half = e.pitch(r) / 2 + 1, part = x.pts.filter(([, yy]) => yy > y - half - 4 && yy < y + half + 4)
    if (part.length > 1) rope(e, trace(part), x, tint(e, x) * (x.w <= 0 ? 0.3 : 0.75))
  }
}
/** Bugün: kürenin ışıktan atkısı, satırların bir altından bir üstünden geçer */
function weft(e, nx, top, low, front) {
  const { g, pal, body } = e, i = at(0)
  if (nx < e.box.left - 2 || nx > e.w) return
  if (front) {
    g.save(); if (pal.dark) g.globalCompositeOperation = "lighter"
    const l = g.createLinearGradient(nx - 7, 0, nx + 7, 0); l.addColorStop(0, fade(pal.hi, 0)); l.addColorStop(0.5, fade(pal.hi, pal.dark ? 0.34 : 0.6)); l.addColorStop(1, fade(pal.hi, 0)); g.fillStyle = l; g.fillRect(nx - 7, top - 6, 14, low - top - 2); g.restore()
  }
  g.strokeStyle = fade(pal.core); g.lineWidth = 1.5; g.lineCap = "round"; g.beginPath()
  if (front) body.order.forEach((r, q) => { if (q % 2) return; const y = e.yc(r, i), p = e.pitch(r) / 2; g.moveTo(nx, y - p); g.quadraticCurveTo(nx + 2, y, nx, y + p) })
  else { g.moveTo(nx, top - 4); g.lineTo(nx, low - 10) }
  g.stroke()
}
