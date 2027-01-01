// Ufuk'un malzemesi: mürekkep (geçmiş), ışık (gelecek), gümüş (eski ışık). Tuval üstünde çizim işlevleri; hepsi aynı `s` sahnesini alır.
// s: { g, w, h, at, back, ahead, x, y, base, top, orb, dark, c (renkler), reveal, quiet (tayf açıkken ortam ışığı kısılır) }
import { curve, ticks } from "@tyro/ui"

/** Rengi saydamlaştır (#rrggbb ya da rgb/oklab metni) */
export function alpha(c, a) {
  if (c.startsWith("#")) { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})` }
  return c.startsWith("rgb(") ? c.replace("rgb(", "rgba(").replace(/\)$/, `,${a})`) : c
}
/** Haftalık titremeyi alan 1-2-1 yumuşatma: çukurlar (bayramlar) kaybolmaz */
export const soft = (v, i) => ((v[i - 1] ?? v[i]) + 2 * v[i] + (v[i + 1] ?? v[i])) / 4
export const smooth = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x) }
export const mix = (a, b, t) => a + (b - a) * t

/** Zaman ölçeği: kürenin iki yanı aynı ölçekte; `gap` kürenin sağında açılan boşluk (prizma oraya girer) */
export function timeOf({ w, at, back, ahead, pad, gap = 0 }) {
  const per = Math.max(0.1, (w - pad.left - pad.right - gap) / (back + ahead)), ox = pad.left + (back - 0.5) * per, c = at - 0.5
  const x = (i) => ox + (i - c) * per + (i > c ? gap : 0)
  x.per = per; x.ox = ox; x.start = ox + gap
  x.invert = (p) => (p <= ox ? c + (p - ox) / per : p >= ox + gap ? c + (p - ox - gap) / per : null)
  return x
}
const colors = new WeakMap()
/** Tuvalin okuduğu renkler; tema ya da uygulama değişince yeniden okunur */
export function paletteOf(el, theme) {
  const had = colors.get(el)
  if (had?.theme === theme) return had
  const css = getComputedStyle(el), v = (n) => css.getPropertyValue(n).trim()
  const c = { theme, font: v("--ty-font"), paper: v("--ty-paper"), ink: v("--ty-ink"), ink3: v("--ty-ink-3"), ink4: v("--ty-ink-4"), line: v("--ty-line"), line2: v("--ty-line-2"), hi: v("--ty-light-hi"), light: v("--ty-light"), core: v("--ty-light-ink"), c1: v("--ty-c1"), c2: v("--ty-c2"), c3: v("--ty-c3"), c4: v("--ty-c4"), c5: v("--ty-c5") }
  colors.set(el, c)
  return c
}
let spare
/** Aynı boyda geçici tuval (yarı çözünürlük: ışık zaten yumuşak): maskelenip sahneye konur */
export function light2d(w, h, paint) {
  spare ??= document.createElement("canvas")
  const k = 0.5, q = spare.getContext("2d")
  spare.width = Math.max(1, Math.round(w * k)); spare.height = Math.max(1, Math.round(h * k))
  q.setTransform(k, 0, 0, k, 0, 0)
  paint(q)
  return spare
}
const stops = (gr, list) => { for (const [t, c] of list) gr.addColorStop(Math.min(1, Math.max(0, t)), c); return gr }

/** Zemin çizgisi ve değer çizgileri: yalnız gelecekte, küreye doğru kaybolur. corner: sağ köşede taş duruyor, en alttaki değer onun altında kalmasın */
export function ground({ g, w, orb, x, y, base, top, c, reveal, quiet, ahead }, [y0, y1], format, run, corner) {
  const tail = Math.min(ahead, run.mid.length), n = Math.max(2, Math.ceil(74 / x.per)), up = y(Math.max(...run.hi.slice(tail - n, tail))) - 8, dn = y(Math.min(...run.lo.slice(tail - n, tail))) + 20
  g.lineWidth = 1
  const fade = stops(g.createLinearGradient(orb.x, 0, w, 0), [[0, "transparent"], [0.5, c.line], [1, c.line]])
  g.save(); g.globalAlpha = 1 - quiet
  g.font = `440 10.5px ${c.font}`; g.textAlign = "right"; g.fillStyle = c.ink3
  // En üstteki değer ölçüyü de söyler: çizgi haftalıktır
  let named = false
  for (const t of ticks(y0, y1, 4).sort((a, b) => b - a)) {
    const yy = Math.round(y(t)) + 0.5
    if (yy > base - 14 || yy < top) continue
    g.strokeStyle = fade; g.beginPath(); g.moveTo(orb.x, yy); g.lineTo(w, yy); g.stroke()
    if (format && !(corner && yy > base - 34) && (yy < up || yy > dn)) { g.globalAlpha = (1 - quiet) * reveal; g.fillText(named ? format(t) : `${format(t)}/hafta`, w - 14, yy - 5); g.globalAlpha = 1 - quiet; named = true }
  }
  g.restore()
  const by = Math.round(base) + 0.5
  g.strokeStyle = stops(g.createLinearGradient(0, 0, w, 0), [[0, "transparent"], [0.08, c.line2], [0.94, c.line2], [1, "transparent"]])
  g.beginPath(); g.moveTo(0, by); g.lineTo(w, by); g.stroke()
}
/** Işık havuzu: küreden ileri açılan yumuşak koni ve kürenin çevresindeki hale */
export function pool({ g, w, h, base, orb, dark, c, reveal, quiet }) {
  // Yanış: ışık bir an parlar, sonra yerine oturur
  const flare = 1 + 0.75 * Math.sin(Math.PI * Math.min(1, reveal)) ** 2, lit = (a) => Math.min(1, a * flare), R = Math.max(w - orb.x, 260) * 1.05, cone = light2d(w, h, (q) => {
    const p = stops(q.createRadialGradient(orb.x, orb.y, 4, orb.x, orb.y, R), [[0, alpha(c.hi, lit(dark ? 0.36 : 0.62))], [0.3, alpha(c.hi, lit(dark ? 0.15 : 0.24))], [1, alpha(c.hi, dark ? 0.02 : 0.03)]])
    q.fillStyle = p; q.fillRect(0, 0, w, h)
    q.globalCompositeOperation = "destination-in"
    q.fillStyle = stops(q.createConicGradient(-Math.PI, orb.x, orb.y), [[0, 0], [0.22, 0], [0.33, 0.55], [0.43, 1], [0.57, 1], [0.67, 0.55], [0.78, 0], [1, 0]].map(([t, v]) => [t, `rgba(0,0,0,${v})`]))
    q.fillRect(0, 0, w, h)
    q.fillStyle = stops(q.createLinearGradient(0, base - 90, 0, h - 12), [[0, "#000"], [1, "rgba(0,0,0,0)"]]); q.fillRect(0, 0, w, h)
  })
  g.save(); g.globalAlpha = reveal * (1 - 0.72 * quiet); g.drawImage(cone, 0, 0, w, h); g.globalAlpha = reveal
  g.fillStyle = stops(g.createRadialGradient(orb.x, orb.y, 8, orb.x, orb.y, 150), [[0, alpha(c.hi, lit(dark ? 0.5 : 0.7))], [0.35, alpha(c.hi, lit(dark ? 0.16 : 0.22))], [1, alpha(c.hi, 0)]])
  g.fillRect(orb.x - 150, orb.y - 150, 300, 300); g.restore()
}
/** Işık demeti: yüzlerce olası yol, ortasında en olası yolun çekirdeği. front: tayf dalgasının geldiği yer; onun solu artık demet değildir */
export function beam(s, run, tone, { strong = true, front = 0, n = run.paths.length } = {}) {
  const { g, w, h, at, ahead, x, y, orb, dark, c, reveal } = s, edge = orb.x + (w - orb.x) * reveal + 2, end = Math.min(ahead + 2, run.mid.length), WAVE = 90
  if (front > w + WAVE) return
  // Açılışta ışığın ucu dik kesilmez: karanlığa doğru erir
  const tip = (px) => (reveal < 1 ? smooth((edge - px) / mix(40, 190, Math.sin(Math.PI * reveal))) : 1), keep = (px) => tip(px) * (front ? smooth((px - front + WAVE) / WAVE) : 1), span = w - orb.x || 1, STOPS = reveal < 1 ? 28 : 14
  const grade = (f) => { const gr = g.createLinearGradient(orb.x, 0, w, 0); for (let q = 0; q <= STOPS; q++) { const t = q / STOPS; gr.addColorStop(t, f(t, keep(orb.x + t * span))) } return gr }
  g.save(); g.beginPath(); g.rect(orb.x - 40, 0, edge - orb.x + 40, h); g.clip()
  g.lineJoin = "round"; g.lineCap = "round"
  g.save()
  if (dark) g.globalCompositeOperation = "lighter"
  g.strokeStyle = grade((t, k) => alpha(tone[1], k * (dark ? mix(0.2, 0.09, Math.min(1, t * 1.4)) : mix(0.3, 0.17, Math.min(1, t * 1.4)))))
  g.lineWidth = strong ? 1.15 : 0.9
  const xs = Array.from({ length: end }, (_, i) => x(at + i + 0.5))
  for (let j = 0; j < n; j++) {
    const p = run.paths[j]
    g.beginPath(); g.moveTo(orb.x, orb.y)
    let px = orb.x, py = orb.y
    // Teller küreden çıkar: ilk haftalarda gerçek değere doğru açılır
    for (let i = 0; i < end; i++) { const m = Math.min(1, (i + 1) / 5), yy = orb.y * (1 - m) + y(soft(p, i)) * m; g.quadraticCurveTo(px, py, (px + xs[i]) / 2, (py + yy) / 2); px = xs[i]; py = yy }
    g.lineTo(px, py); g.stroke()
  }
  g.restore()
  const path = new Path2D(curve([[orb.x, orb.y], ...xs.map((xx, i) => { const m = Math.min(1, (i + 1) / 5); return [xx, orb.y * (1 - m) + y(soft(run.mid, i)) * m] })]))
  if (strong) { g.save(); g.shadowColor = alpha(c.hi, 0.9); g.shadowBlur = 16; g.strokeStyle = grade((t, k) => alpha(c.hi, 0.7 * k)); g.lineWidth = 5; g.stroke(path); g.restore() }
  g.strokeStyle = grade((t, k) => alpha(tone[2], k)); g.lineWidth = strong ? 2 : 1.5; g.stroke(path)
  g.restore()
}
/** Eski ışık: gümüş çekirdek; iki çizginin arası fark (kazanç aydınlık, kayıp gümüş) */
export function drift({ g, at, ahead, x, y, orb, w, h, c, dark, reveal }, run, old) {
  const n = Math.min(ahead, run.mid.length), way = (r) => [[orb.x, orb.y], ...Array.from({ length: n }, (_, i) => { const m = Math.min(1, (i + 1) / 5); return [x(at + i + 0.5), orb.y * (1 - m) + y(soft(r.mid, i)) * m] })], a = way(run), b = way(old)
  g.save(); g.beginPath(); g.rect(orb.x, 0, (w - orb.x) * reveal, h); g.clip()
  const up = a.reduce((s, p, i) => s + b[i][1] - p[1], 0) > 0
  g.fillStyle = up ? alpha(c.hi, dark ? 0.3 : 0.55) : alpha(c.ink4, 0.4); g.fill(new Path2D(`${curve(a)}L${curve([...b].reverse()).slice(1)}Z`))
  const line = new Path2D(curve(b)); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = alpha(c.paper, 0.75); g.lineWidth = 4; g.stroke(line); g.strokeStyle = dark ? "#c9cad6" : "#8b8c99"; g.lineWidth = 1.7; g.stroke(line); g.restore()
}
/** Mürekkep: gerçekleşen satış. Altındaki iz kürenin ışığına yaklaştıkça erir (dik kesilmez) */
export function ink({ g, w, h, at, back, x, y, base, top, orb, dark, c }, v, dpr) {
  const pts = []
  for (let i = Math.max(0, at - Math.ceil(back) - 2); i < at; i++) pts.push([x(i + 0.5), i === at - 1 ? orb.y : y(soft(v, i))])
  if (pts.length < 2) return
  const d = curve(pts), body = new Path2D(`${d}L${pts[pts.length - 1][0]} ${base}L${pts[0][0]} ${base}Z`), melt = Math.min(230, orb.x * 0.62)
  g.drawImage(light2d(w, h, (q) => {
    q.fillStyle = stops(q.createLinearGradient(0, top, 0, base), [[0, alpha(c.ink, dark ? 0.17 : 0.16)], [1, alpha(c.ink, 0)]]); q.fill(body)
    q.globalCompositeOperation = "destination-in"
    q.fillStyle = stops(q.createLinearGradient(orb.x - melt, 0, orb.x, 0), [[0, "rgba(0,0,0,1)"], [0.55, "rgba(0,0,0,.5)"], [1, "rgba(0,0,0,0)"]]); q.fillRect(0, 0, w, h)
  }), 0, 0, w, h)
  g.save(); g.shadowColor = dark ? "rgba(0,0,0,.8)" : "rgba(15,15,28,.3)"; g.shadowBlur = 9; g.shadowOffsetX = 2 * dpr; g.shadowOffsetY = 6 * dpr
  g.strokeStyle = c.ink; g.lineWidth = 2.4; g.lineJoin = "round"; g.lineCap = "round"; g.stroke(new Path2D(d)); g.restore()
  // sol kenarda mürekkep solar
  const dim = Math.min(90, orb.x * 0.5)
  g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = stops(g.createLinearGradient(0, 0, dim, 0), [[0, "rgba(0,0,0,1)"], [1, "rgba(0,0,0,0)"]]); g.fillRect(0, 0, dim, base - 1); g.restore()
}
/** Kesik iz: geçen yıl (noktalı) ya da hedef (kesik); ilk haftalarda küreye bağlanmaz */
export function trace({ g, x, at, y, reveal }, v, { dash, tone, a, width, from = 0 }) {
  const pts = []
  for (let i = from; i < v.length; i++) if (v[i] != null) pts.push([x(at + i + 0.5), y(soft(v, i))])
  if (pts.length < 4) return
  g.save(); g.globalAlpha = a * reveal; g.setLineDash(dash); g.lineCap = "round"; g.strokeStyle = tone; g.lineWidth = width; g.stroke(new Path2D(curve(pts))); g.restore()
}
/** Hedef çizgisi: ışığın üstünden geçer, adı en çok yukarıda kaldığı yerde yazar */
export function target(s, goal, mid, mute) {
  const { g, x, y, at, ahead, c, reveal, w } = s, v = goal.slice(0, ahead)
  trace(s, v, { dash: [6, 5], tone: c.ink, a: 0.62, width: 1.35, from: 4 })
  let best = -1, top = -Infinity
  for (let i = 7; i < v.length - 5; i++) { const d = Math.min(goal[i] - mid[i], goal[i] * 0.03) + goal[i] * 0.2; if (d > top) { top = d; best = i } }
  if (best < 0 || w < 600 || mute) return
  g.save(); g.globalAlpha = reveal; g.font = `520 11px ${c.font}`; g.textAlign = "center"; g.fillStyle = c.ink; g.strokeStyle = c.paper; g.lineWidth = 4; g.lineJoin = "round"
  const px = x(at + best + 0.5), py = y(goal[best]) - 9; g.strokeText("Hedef", px, py); g.fillText("Hedef", px, py); g.restore()
}
/** Işığın içinden geçen gerçek satış */
export function truth({ g, w, h, x, y, at, ahead, orb, c, reveal }, v, dpr) {
  if (!(v?.length > 1)) return
  const p = [[orb.x, orb.y], ...v.slice(0, ahead).map((q, i) => [x(at + i + 0.5), y(q)])]
  g.save(); g.beginPath(); g.rect(orb.x, 0, (w - orb.x) * reveal, h); g.clip(); g.strokeStyle = c.ink; g.lineWidth = 1.9; g.lineJoin = "round"; g.shadowColor = "rgba(15,15,28,.28)"; g.shadowBlur = 6; g.shadowOffsetY = 4 * dpr; g.stroke(new Path2D(curve(p))); g.restore()
}
/** Taşın gölgesi ya da ışığı: tatil ışığı keser, kampanya ışık ekler */
export function cast({ g, x, base, c, dark, reveal, quiet }, ev, yTop) {
  const a = x(ev.week), b = x(ev.week + ev.len), glow = ev.kind !== "takvim", tone = glow ? c.hi : c.ink, k = ev.on ? (glow ? (dark ? 0.42 : 0.75) : dark ? 0.24 : 0.17) : (1 - quiet) * (glow ? (dark ? 0.1 : 0.17) : dark ? 0.06 : 0.04)
  if (k < 0.002) return
  const gr = stops(g.createLinearGradient(0, base, 0, yTop), [[0, alpha(tone, k)], [1, alpha(tone, 0)]])
  g.save(); g.globalAlpha = reveal; g.fillStyle = gr; g.fillRect(a, yTop, Math.max(3, b - a), base - yTop); g.restore()
}
/** Kesit: o haftada olasılığın biçimi. Dönen değer kutunun yeri */
export function section({ g, x, y, at, base, top, c }, run, hover) {
  const i = hover - at, xs = x(hover + 0.5), vals = run.paths.map((p) => y(p[i])), a = Math.min(...vals) - 18, b = Math.max(...vals) + 18, bw = Math.max(5, (b - a) / 11), pts = []
  let peak = 0
  for (let q = a; q <= b; q += 3) { let s = 0; for (const z of vals) s += Math.exp(-0.5 * ((q - z) / bw) ** 2); pts.push([s, q]); peak = Math.max(peak, s) }
  const width = 46, shape = new Path2D(`M${xs} ${a}L${pts.map(([s, q]) => `${xs + (s / peak) * width} ${q}`).join("L")}L${xs} ${b}Z`)
  g.save(); g.shadowColor = alpha(c.light, 0.5); g.shadowBlur = 18; g.fillStyle = stops(g.createLinearGradient(xs, 0, xs + width, 0), [[0, alpha(c.hi, 0.95)], [1, alpha(c.light, 0.75)]]); g.fill(shape); g.restore()
  stem(g, xs, Math.min(a - 18, top - 8), base, c.light)
  g.fillStyle = c.paper; g.strokeStyle = c.core; g.lineWidth = 2; g.beginPath(); g.arc(xs, y(run.mid[i]), 4.5, 0, 7); g.fill(); g.stroke()
  return a
}
export function stem(g, xs, from, to, tone) {
  g.strokeStyle = stops(g.createLinearGradient(0, from, 0, to), [[0, alpha(tone, 0)], [0.3, alpha(tone, 0.8)], [1, alpha(tone, 0.25)]])
  g.lineWidth = 1; g.beginPath(); g.moveTo(xs, from); g.lineTo(xs, to); g.stroke()
}
/** Geçmiş bir haftada: mürekkebin üstünde nokta */
export function pin({ g, x, base, c }, week, yy) {
  const xs = x(week + 0.5)
  g.strokeStyle = c.line2; g.lineWidth = 1; g.beginPath(); g.moveTo(xs, yy); g.lineTo(xs, base); g.stroke(); g.fillStyle = c.ink; g.beginPath(); g.arc(xs, yy, 4, 0, 7); g.fill()
}
