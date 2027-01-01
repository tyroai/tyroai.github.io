// Kamera: levhaya uzun odakla eğik bakar. Hedefe yumuşak gider; ekran ↔ levha dönüşümü (ışık hedefleri, imleç, etiketler) buradan.
import { clamp } from "@tyro/ui"

const FOV = 0.46, NEAR = 0.05
export class Camera {
  constructor(phone) {
    this.home = phone ? { x: -0.25, y: 0.42, az: -1.36, tilt: 0.86 } : { x: 0.12, y: -0.1, az: 0, tilt: 0.66 }
    this.at = { ...this.home, zoom: 1, sx: 0, sy: 0 }; this.to = { ...this.at }; this.w = 1; this.h = 1; this.phone = phone
  }
  /** pad: { top, bottom, side, snug } sahnenin çevresinde boş kalan pay; snug: seçilen yer kartı doldurur · clear: kahraman rakamın kutusu [sağ, alt] · orb: merkez kulesinin tepesi. Küre yazının üstüne düşüyorsa levha, altında kalana dek alçalır */
  resize(w, h, pad, clear, orb) {
    this.w = w; this.h = h
    for (let top = pad.top; top < pad.top + 90; top += 4) {
      this.pad = { ...pad, top }; this.fit = this.phone ? Math.min(w / 8, (h - top - pad.bottom) / 8.6) : Math.min((w - (pad.side ?? 40)) / 16.2, (h - top - pad.bottom) / 5.6)
      if (!clear || !this.covers(clear, orb)) break
    }
  }
  /** Açılış bakışında kürenin yeri (payıyla) kutuya değiyor mu */
  covers([x, y], orb) { const was = this.at; this.at = { ...this.home, zoom: 1, sx: 0, sy: 0 }; this.build(); const p = this.project(...orb); this.at = was; return p.x < x + 24 && p.y < y + 24 }
  /** box: [x0, y0, x1, y1] · shift: ekranın boş kalan yarısına kaydır (px) */
  look({ x = this.home.x, y = this.home.y, zoom = 1, sx = 0, sy = 0, az = this.home.az, tilt = this.home.tilt }) { Object.assign(this.to, { x, y, zoom, sx, sy, az, tilt }) }
  box([x0, y0, x1, y1], shift = {}, max = 4.6) { const [W, H] = this.phone ? [y1 - y0, x1 - x0] : [x1 - x0, y1 - y0], room = this.w - Math.abs(shift.sx ?? 0) * 2; this.look({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, zoom: clamp(this.pad.snug ? Math.min((room * 0.8) / W, ((this.h - this.pad.top - this.pad.bottom) * 0.86) / H) / this.fit : Math.min((room * 0.62) / (W * this.fit), (this.h * 0.4) / (H * this.fit)), 1, max), tilt: this.home.tilt - (this.phone ? 0.34 : 0.1), ...shift }) }
  orbit(da, dt) { this.to.az = clamp(this.to.az + da, this.home.az - 0.7, this.home.az + 0.7); this.to.tilt = clamp(this.to.tilt + dt, 0.12, 1.12) }
  step(dt, calm) {
    const k = calm ? 1 : 1 - Math.exp(-dt * 5.2)
    let move = 0
    for (const q in this.to) { const d = this.to[q] - this.at[q]; if (Math.abs(d) < 1e-4) this.at[q] = this.to[q]; else { this.at[q] += d * k; move = 1 } }
    this.build()
    return move > 0
  }
  build() {
    const { x, y, zoom, az, tilt, sx, sy } = this.at, { w, h } = this, T = Math.tan(FOV / 2), dist = h / 2 / T / (this.fit * zoom)
    // f: bakış yönü, r: sağ, u: yukarı
    const s = Math.sin(tilt), c = Math.cos(tilt), sa = Math.sin(-az), ca = Math.cos(-az), f = [sa * s, ca * s, -c], r = [ca, -sa, 0], u = [sa * c, ca * c, s]
    const eye = [x - f[0] * dist, y - f[1] * dist, -f[2] * dist], far = dist + 14
    const px = 1 / (T * (w / h)), py = 1 / T, za = (far + NEAR) / (far - NEAR), zb = (-2 * far * NEAR) / (far - NEAR), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    // ekran kayması: merceğin açık olduğu yana göre sahne ortalanır; pad ile üst rakam ve alt şerit hesaba katılır
    const ox = (-2 * sx) / w, oy = (2 * sy + (this.pad.bottom - this.pad.top)) / h
    const rows = [r.map((v, i) => v * px + f[i] * ox), u.map((v, i) => v * py + f[i] * oy), f.map((v) => v * za), f]
    const t = [-dot(r, eye) * px - dot(f, eye) * ox, -dot(u, eye) * py - dot(f, eye) * oy, -dot(f, eye) * za + zb, -dot(f, eye)]
    const m = (this.m ??= new Float32Array(16))
    for (let i = 0; i < 4; i++) { m[i] = rows[i][0]; m[4 + i] = rows[i][1]; m[8 + i] = rows[i][2]; m[12 + i] = t[i] }
    Object.assign(this, { eye, f, r, u, dist, T, ox, oy, scale: this.fit * zoom })
  }
  project(x, y, z = 0) {
    const m = this.m, w = m[3] * x + m[7] * y + m[11] * z + m[15]
    return { x: ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w / 2 + 0.5) * this.w, y: (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w / 2) * this.h, k: this.dist / w }
  }
  /** Ekran noktasının levhada düştüğü yer (z yüksekliğinde) */
  ground(sx, sy, z = 0) {
    const { r, u, f, eye, T, w, h } = this, nx = ((sx / w) * 2 - 1 - this.ox) * T * (w / h), ny = (1 - (sy / h) * 2 - this.oy) * T, d = [0, 1, 2].map((i) => f[i] + r[i] * nx + u[i] * ny), t = (z - eye[2]) / d[2]
    return t > 0 ? [eye[0] + d[0] * t, eye[1] + d[1] * t] : null
  }
}
