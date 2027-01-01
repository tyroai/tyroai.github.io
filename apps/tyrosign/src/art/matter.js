// Malzeme aileleri: dalga (kesme kâğıt deniz), dokuma (üstten alttan geçen şerit), mürekkep (ebru teknesi), çini (sırlı karo), topoğrafya (kabartma harita).
import { rgba } from "../brand/palettes.js"
import { DEG, letters, ok, okRgb, orb, words } from "./util.js"

const shadow = (c, col, blur, x, y) => { const k = c.getTransform(), s = Math.hypot(k.a, k.b); c.shadowColor = col; c.shadowBlur = blur * s; c.shadowOffsetX = x * s; c.shadowOffsetY = y * s }

/** Kıyıdan derine: üstteki kat alttakine gölge düşürür; kıyı yazıya, derin göze kalır */
export function dalga(c, r, p, w, h, seed) {
  const l = letters(seed), q = w / h, m = Math.min(w, h), D = Math.hypot(w, h), n = 9, tilt = (q > 2.4 ? 9 : q > 1.15 ? 20 : 30) * DEG
  // eşlik rengi yalnız bir katta: suyun içinden geçen tek sıcak akıntı
  const coat = p.dark ? [p.ground, ok(p.ground, p.tint, 0.55), p.tint, ok(p.tint, p.accent, 0.28), p.second, ok(p.tint, p.accent, 0.6), p.accent, ok(p.accent, "#ffffff", 0.3), ok(p.accent, "#ffffff", 0.62)] : [p.ground, ok(p.ground, p.tint, 0.55), p.tint, ok(p.tint, p.accent, 0.34), p.second, ok(p.accent, p.tint, 0.22), p.accent, ok(p.accent, p.ink, 0.5), p.ink], tone = (t) => coat[Math.min(8, Math.round(t * 9))]
  c.fillStyle = coat[8]; c.fillRect(0, 0, w, h)
  c.translate(w / 2, h / 2); c.rotate(-tilt)
  const f1 = r.between(1.1, 1.9), f2 = r.between(2.3, 3.6), o1 = r.between(0, 6), o2 = r.between(0, 6), span = q > 2.4 ? h * 1.25 : h * 1.02
  for (let k = n - 1; k >= 0; k--) {
    const v = l[k % l.length], y0 = -span * 0.42 + (span * 0.98 * k) / (n - 1), A = m * (0.05 + 0.075 * v)
    const Y = (x) => { const u = (x / D) * 6.283; return y0 + A * Math.sin(u * f1 * (q > 2.4 ? 1.5 : 1) + o1 + k * 0.62) + A * 0.42 * Math.sin(u * f2 + o2 - k * 0.9) }
    const col = tone(k / n), g = c.createLinearGradient(0, y0 - m * 0.42, 0, y0 + A * 1.3)
    g.addColorStop(0, ok(col, p.dark ? "#000000" : "#ffffff", 0.16)); g.addColorStop(1, ok(col, p.dark ? "#ffffff" : p.ink, p.dark ? 0.05 : 0.045))
    const path = (d) => { c.beginPath(); for (let i = 0; i <= 90; i++) { const x = -D * 0.6 + (1.2 * D * i) / 90; i ? c.lineTo(x, Y(x) - d) : c.moveTo(x, Y(x) - d) } }
    path(0); c.lineTo(D, -D); c.lineTo(-D, -D); c.closePath()
    c.save(); shadow(c, rgba(p.dark ? "#000000" : p.ink, p.dark ? 0.7 : 0.42), m * 0.055, m * 0.012, m * 0.024); c.fillStyle = g; c.fill(); c.restore()
    c.strokeStyle = rgba("#ffffff", p.dark ? 0.2 : 0.55); c.lineWidth = m * 0.0026; path(m * 0.0014); c.stroke()
    // oyma çizgileri: kıyıya paralel, uzaklaştıkça söner
    for (let s = 1; s <= 6; s++) { c.strokeStyle = rgba(k > 3 && !p.dark ? "#ffffff" : p.ink, 0.2 * (1 - s / 7)); c.lineWidth = m * 0.0015; path(s * m * (0.013 + 0.004 * s)); c.stroke() }
  }
}

/** Adın kumaşı: şeritlerin eni ve rengi harflerden, her kesişmede biri üstten geçer */
export function dokuma(c, r, p, w, h, seed) {
  const l = letters(seed), m = Math.min(w, h), D = Math.hypot(w, h) * 1.04, ink = p.dark ? "#000000" : p.ink, u = m * r.between(0.082, 0.1)
  // çözgü vurgunun ailesinden, atkı zeminin ailesinden: ikisi karışınca desen okunur
  const deep = [p.accent, ok(p.accent, p.dark ? "#000000" : p.ink, 0.38), p.accent, ok(p.accent, p.tint, 0.32)], pale = p.dark ? [ok(p.tint, "#ffffff", 0.12), p.tint, p.second, ok(p.tint, "#000000", 0.3)] : [p.tint, ok(p.tint, p.ground, 0.6), p.second, ok(p.tint, p.accent, 0.18)]
  const sett = [...l, ...[...l].reverse()], start = r.int(0, 3)
  const row = (o, cols) => { const out = []; for (let x = -D / 2, k = o; x < D / 2; k++) { const v = sett[k % sett.length], s = u * (0.5 + v * 1.3); out.push({ x, s, col: cols[(Math.floor(v * 11) + start) % 4] }); x += s + u * 0.07 } return out }
  const warp = row(0, deep), weft = row(3, pale)
  c.fillStyle = ok(p.ink, "#000000", 0.35); c.fillRect(0, 0, w, h)
  c.translate(w / 2, h / 2); c.rotate(r.pick([-34, -28, 38]) * DEG)
  // silindir kabarması: kenarlar koyu, sırt aydınlık
  const round = (g, col) => [[0, ok(col, ink, 0.34)], [0.1, ok(col, ink, 0.04)], [0.34, ok(col, "#ffffff", p.dark ? 0.1 : 0.2)], [0.8, col], [1, ok(col, ink, 0.32)]].forEach(([s, k]) => g.addColorStop(s, k))
  const ply = (a, b, s, v) => { c.strokeStyle = rgba(ink, 0.12); c.lineWidth = u * 0.014; c.beginPath(); for (let i = 1; i < 7; i++) { const o = (s * i) / 7; v ? (c.moveTo(a + o, b[0]), c.lineTo(a + o, b[1])) : (c.moveTo(b[0], a + o), c.lineTo(b[1], a + o)) } c.stroke() }
  for (const a of warp) { const g = c.createLinearGradient(a.x, 0, a.x + a.s, 0); round(g, a.col); c.fillStyle = g; c.fillRect(a.x, -D / 2, a.s, D); ply(a.x, [-D / 2, D / 2], a.s, true) }
  weft.forEach((b, j) => {
    const g = c.createLinearGradient(0, b.x, 0, b.x + b.s); round(g, b.col)
    for (let i = 0; i < warp.length; i++) {
      if ((i + j * 2) % 4 > 1 || (i + j * 2) % 4 < 0) continue
      let e = i; while (e + 1 < warp.length && (e + 1 + j * 2) % 4 < 2) e++
      const x0 = warp[i].x - u * 0.07, x1 = warp[e].x + warp[e].s + u * 0.07
      c.fillStyle = rgba(ink, 0.3); c.fillRect(x0 + u * 0.02, b.x + u * 0.06, x1 - x0 + u * 0.12, b.s + u * 0.07)
      c.fillStyle = g; c.fillRect(x0, b.x, x1 - x0, b.s); ply(b.x, [x0, x1], b.s, false)
      for (const [a, z] of [[x0, u * 0.34], [x1, -u * 0.34]]) { const s = c.createLinearGradient(a, 0, a + z, 0); s.addColorStop(0, rgba(ink, 0.42)); s.addColorStop(1, rgba(ink, 0)); c.fillStyle = s; c.fillRect(Math.min(a, a + z), b.x, Math.abs(z), b.s) }
      i = e
    }
  })
}

/** Ebru: her harf tekneye bir damla; damla öncekileri iter, sonra biz (tarak) çekilir */
export function murekkep(c, r, p, w, h, seed) {
  const l = letters(seed), m = Math.min(w, h), q = w / h, N = 170, drops = []
  const cols = p.dark ? [p.accent, p.ground, p.second, p.tint, ok(p.accent, "#000000", 0.45)] : [p.accent, p.ground, p.ink, p.tint, p.second, ok(p.accent, p.ink, 0.35)], hub = [[0.12, 0.2], [0.44, 0.86], [0.7, 0.3], [0.96, 0.78], [0.3, 0.5], [0.86, 0.06]].map(([x, y]) => [w * (x + r.gauss(0, 0.06)), h * (y + r.gauss(0, 0.06))])
  const total = 66
  for (let k = 0; k < total; k++) {
    const [hx, hy] = hub[k % 6], x = hx + r.gauss(0, 0.06) * m, y = hy + r.gauss(0, 0.06) * m, R = m * (0.05 + 0.15 * l[k % l.length]) * Math.min(1.7, Math.sqrt(q)) * (k > 48 ? 0.55 : 1)
    for (const d of drops) for (const P of d.pts) { const dx = P[0] - x, dy = P[1] - y, s = Math.sqrt(1 + (R * R) / (dx * dx + dy * dy + 1e-6)); P[0] = x + dx * s; P[1] = y + dy * s }
    drops.push({ col: cols[(k + (k >> 3)) % cols.length], pts: Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; return [x + Math.cos(a) * R, y + Math.sin(a) * R] }) })
  }
  // gelgit: geniş, yumuşak iki yönlü çekiş; ardından üç bükülme
  const all = (f) => { for (const d of drops) for (const P of d.pts) f(P) }
  const a = r.between(-30, 40) * DEG, ca = Math.cos(a), sa = Math.sin(a), f = r.between(3.2, 4.6) / m, A = m * r.between(0.09, 0.14)
  all((P) => { const v = -P[0] * sa + P[1] * ca, k = A * Math.sin(v * f * 2) + A * 0.5 * Math.sin(v * f * 5); P[0] += ca * k; P[1] += sa * k })
  for (let k = 0; k < 4; k++) { const x = w * r.between(0.1, 0.95), y = h * r.between(0.1, 0.9), R = m * r.between(0.3, 0.55), t = r.between(0.9, 1.9) * (k % 2 ? 1 : -1); all((P) => { const dx = P[0] - x, dy = P[1] - y, z = t * Math.exp(-(dx * dx + dy * dy) / (R * R)), cz = Math.cos(z), sz = Math.sin(z); P[0] = x + dx * cz - dy * sz; P[1] = y + dx * sz + dy * cz }) }
  c.lineJoin = "round"
  for (const d of drops) { c.fillStyle = d.col; c.beginPath(); d.pts.forEach((P, i) => { const Q = d.pts[(i + 1) % N], X = (P[0] + Q[0]) / 2, Y = (P[1] + Q[1]) / 2; i ? c.quadraticCurveTo(P[0], P[1], X, Y) : c.moveTo(X, Y) }); c.closePath(); c.fill(); c.strokeStyle = rgba(p.ground, 0.55); c.lineWidth = m * 0.0016; c.stroke() }
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, rgba("#ffffff", p.dark ? 0.06 : 0.2)); g.addColorStop(0.5, rgba("#ffffff", 0)); g.addColorStop(1, rgba(p.dark ? "#000000" : p.ink, 0.22)); c.fillStyle = g; c.fillRect(0, 0, w, h)
}

/** Sırlı karo: iki motif satranç gibi dizilir, addaki harfler bazı karoları ters renge çevirir */
export function cini(c, r, p, w, h, seed) {
  const l = letters(seed), q = w / h, rows = q > 2.4 ? 3 : q > 1.15 ? r.pick([4, 5]) : r.pick([4, 5]), s = h / rows, cols = Math.ceil(w / s), ink = p.dark ? "#000000" : p.ink
  const two = r.pick([["yaprak", "yildiz"], ["yaprak", "halka"], ["yildiz", "halka"], ["lale", "halka"], ["lale", "yildiz"]]), A = [p.ground, p.accent, p.second], B = [p.accent, p.ground, p.tint]
  const arc = (x, y, R, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill() }
  const lens = (x, y, a, len, fat, col) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len / 2, -fat, len, 0); c.quadraticCurveTo(len / 2, fat, 0, 0); c.fill(); c.restore() }
  const MOTIF = {
    yaprak(x, y, [bg, f, e]) { for (let k = 0; k < 4; k++) lens(x, y, (45 + k * 90) * DEG, s * 0.707, s * 0.27, f); for (let k = 0; k < 4; k++) lens(x, y, (45 + k * 90) * DEG, s * 0.56, s * 0.1, bg); for (let k = 0; k < 4; k++) lens(x, y, k * 90 * DEG, s * 0.5, s * 0.12, e); arc(x, y, s * 0.085, bg); arc(x, y, s * 0.045, f) },
    yildiz(x, y, [bg, f, e]) { for (const k of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) arc(x + (k[0] * s) / 2, y + (k[1] * s) / 2, s * 0.24, e); for (const a of [0, 45]) { c.save(); c.translate(x, y); c.rotate(a * DEG); c.fillStyle = f; c.fillRect(-s * 0.3, -s * 0.3, s * 0.6, s * 0.6); c.restore() } arc(x, y, s * 0.24, bg); for (let k = 0; k < 8; k++) lens(x, y, k * 45 * DEG, s * 0.21, s * 0.055, f); arc(x, y, s * 0.05, e) },
    halka(x, y, [bg, f, e]) { for (const k of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = x + (k[0] * s) / 2, Y = y + (k[1] * s) / 2; arc(X, Y, s * 0.46, f); arc(X, Y, s * 0.35, bg); arc(X, Y, s * 0.25, e); arc(X, Y, s * 0.14, bg) } arc(x, y, s * 0.1, f) },
    lale(x, y, [bg, f, e]) { for (let k = 0; k < 4; k++) { const a = (45 + k * 90) * DEG; lens(x, y, a, s * 0.68, s * 0.24, f); lens(x, y, a - 0.3, s * 0.66, s * 0.1, f); lens(x, y, a + 0.3, s * 0.66, s * 0.1, f); lens(x, y, a, s * 0.5, s * 0.09, e) } for (let k = 0; k < 4; k++) { const X = x + Math.cos(k * 90 * DEG) * s * 0.5, Y = y + Math.sin(k * 90 * DEG) * s * 0.5; arc(X, Y, s * 0.13, e); arc(X, Y, s * 0.06, bg) } arc(x, y, s * 0.075, bg) },
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const v = l[(i * 3 + j * 5) % l.length], odd = (i + j) % 2, X = i * s, Y = j * s, set = odd ? (v > 0.78 ? [p.second, p.ground, p.accent] : B) : v > 0.84 ? [p.tint, p.accent, p.ground] : A
    c.save(); c.beginPath(); c.rect(X, Y, s, s); c.clip(); c.fillStyle = set[0]; c.fillRect(X, Y, s, s); MOTIF[two[odd]](X + s / 2, Y + s / 2, set)
    const g = c.createLinearGradient(X, Y, X + s, Y + s), t = 0.75 + v * 0.5 // her karo fırında biraz başka eğilir
    g.addColorStop(0, rgba("#ffffff", (p.dark ? 0.14 : 0.3) * t)); g.addColorStop(0.42, rgba("#ffffff", 0)); g.addColorStop(1, rgba(ink, 0.2 * t)); c.fillStyle = g; c.fillRect(X, Y, s, s)
    c.strokeStyle = rgba("#ffffff", p.dark ? 0.16 : 0.5); c.lineWidth = s * 0.014; c.beginPath(); c.moveTo(X + s * 0.02, Y + s * 0.98); c.lineTo(X + s * 0.02, Y + s * 0.02); c.lineTo(X + s * 0.98, Y + s * 0.02); c.stroke()
    c.strokeStyle = rgba(ink, 0.4); c.lineWidth = s * 0.018; c.strokeRect(X, Y, s, s); c.restore()
  }
}

/** Kabartma harita: her kelime bir zirve, harfler yamaçları; katlar gölge düşürür, ince çizgiler gerçek eş yükselti */
export function topografya(c, r, p, w, h, seed) {
  const cell = Math.sqrt((w * h) / 9000), gx = Math.ceil(w / cell) + 1, gy = Math.ceil(h / cell) + 1, m = Math.min(w, h), q = w / h, ink = p.dark ? "#000000" : p.ink
  const l = letters(seed), hills = words(seed).map((x, i) => ({ x: w * (q > 2.4 ? 0.6 + i * 0.26 : 0.62 - i * 0.34), y: h * (0.4 + i * 0.3), s: m * (0.24 + 0.1 * x[0]), a: 1 - i * 0.3 }))
  l.slice(0, 9).forEach((v, i) => hills.push({ x: w * r.between(q > 2.4 ? 0.36 : 0.02, 1.02), y: h * r.between(-0.05, 1.05), s: m * (0.1 + 0.15 * v), a: (i % 3 ? 1 : -0.7) * (0.22 + 0.3 * v) }))
  const o = [r.between(0, 6), r.between(0, 6), r.between(0, 6)], H = new Float32Array(gx * gy)
  let lo = 9, hi = -9
  for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
    const X = i * cell, Y = j * cell, U = X / m, V = Y / m, wx = X + m * 0.05 * Math.sin(V * 9 + o[0]) + m * 0.02 * Math.sin(V * 21 + U * 7), wy = Y + m * 0.05 * Math.sin(U * 8 + o[1]) + m * 0.02 * Math.sin(U * 19 - V * 9)
    let z = 0.09 * Math.sin(U * 2.6 + o[2]) * Math.cos(V * 3.1 + o[0]) + 0.025 * Math.sin(U * 11 + V * 6)
    for (const k of hills) z += k.a * Math.exp(-((wx - k.x) ** 2 + (wy - k.y) ** 2) / (2 * k.s * k.s))
    H[j * gx + i] = z; if (z < lo) lo = z; if (z > hi) hi = z
  }
  for (let k = 0; k < H.length; k++) H[k] = Math.min(1, Math.max(0, (H[k] - lo) / (hi - lo)))
  const LV = 13, tone = p.dark ? [p.ground, p.tint, ok(p.tint, p.accent, 0.45), p.accent, p.second, ok(p.second, "#ffffff", 0.4)] : [p.ground, p.tint, ok(p.tint, p.second, 0.55), p.second, p.accent, ok(p.accent, p.ink, 0.5)]
  const lut = Array.from({ length: LV + 1 }, (_, k) => { const x = Math.min(0.999, k / LV) * (tone.length - 1), i = Math.floor(x); return okRgb(tone[i], tone[i + 1], x - i) })
  const S = Math.max(2, Math.min(5, Math.round(cell / 1.6))), iw = (gx - 1) * S, ih = (gy - 1) * S, cv = document.createElement("canvas"); cv.width = iw; cv.height = ih
  const x2 = cv.getContext("2d"), im = x2.createImageData(iw, ih), tier = new Float32Array(iw * ih)
  for (let y = 0; y < ih; y++) { const j = Math.floor(y / S), v = y / S - j; for (let x = 0; x < iw; x++) { const i = Math.floor(x / S), u = x / S - i, a = j * gx + i; tier[y * iw + x] = (H[a] * (1 - u) + H[a + 1] * u) * (1 - v) + (H[a + gx] * (1 - u) + H[a + gx + 1] * u) * v } }
  const sh = Math.max(1, Math.round((m * 0.011 * S) / cell)), K = [parseInt(ink.slice(1, 3), 16), parseInt(ink.slice(3, 5), 16), parseInt(ink.slice(5, 7), 16)]
  for (let y = 0; y < ih; y++) for (let x = 0; x < iw; x++) {
    const a = y * iw + x, t = Math.min(LV, Math.max(0, Math.floor(tier[a] * LV) || 0)), col = lut[t], f = tier[a] * LV - t
    let d = 0; for (let k = 1; k <= 3; k++) { const b = Math.max(0, y - sh * k) * iw + Math.max(0, x - Math.round(sh * k * 0.7)); if (Math.floor(tier[b] * LV) > t) d += 0.11 }
    const lift = (1 - f) * (p.dark ? 0.02 : 0.05), e = a * 4
    for (let k = 0; k < 3; k++) im.data[e + k] = (col[k] + (255 - col[k]) * lift) * (1 - d) + K[k] * d
    im.data[e + 3] = 255
  }
  x2.putImageData(im, 0, 0); c.imageSmoothingQuality = "high"; c.drawImage(cv, 0, 0, iw, ih, 0, 0, (gx - 1) * cell, (gy - 1) * cell)
  for (let k = 1; k <= LV; k++) {
    const z = k / LV; c.beginPath()
    for (let j = 0; j < gy - 1; j++) for (let i = 0; i < gx - 1; i++) {
      const a = H[j * gx + i], b = H[j * gx + i + 1], d = H[(j + 1) * gx + i], e = H[(j + 1) * gx + i + 1], id = (a > z) | ((b > z) << 1) | ((e > z) << 2) | ((d > z) << 3)
      if (!id || id === 15) continue
      const X = i * cell, Y = j * cell, T = [X + ((z - a) / (b - a)) * cell, Y], Q = [X + cell, Y + ((z - b) / (e - b)) * cell], B = [X + ((z - d) / (e - d)) * cell, Y + cell], L = [X, Y + ((z - a) / (d - a)) * cell]
      const seg = (s, t) => { c.moveTo(s[0], s[1]); c.lineTo(t[0], t[1]) }
      if (id === 1 || id === 14) seg(L, T); else if (id === 2 || id === 13) seg(T, Q); else if (id === 3 || id === 12) seg(L, Q); else if (id === 4 || id === 11) seg(Q, B); else if (id === 6 || id === 9) seg(T, B); else if (id === 7 || id === 8) seg(L, B); else { seg(L, T); seg(Q, B) }
    }
    c.strokeStyle = rgba(k > LV * 0.55 !== p.dark ? "#ffffff" : p.ink, k % 4 ? 0.34 : 0.7); c.lineWidth = m * (k % 4 ? 0.0018 : 0.0032); c.stroke()
  }
  const at = H.indexOf(Math.max(...H)); orb(c, (at % gx) * cell, Math.floor(at / gx) * cell, m * 0.026, p)
}
