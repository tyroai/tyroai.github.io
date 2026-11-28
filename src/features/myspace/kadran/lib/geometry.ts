/**
 * Kadranın geometrisi (saf): dakika → açı → nokta, yay yolu, çakışan işlerin şeritleri. Kadran
 * 12 saatlik tur (08–20 bir tur: 08:00 saatteki 8'in yerinde); merkez (0,0), yukarı 12.
 */

export type Point = [number, number]

/** Merkezden `r` uzaklıkta, saat yönünde `a` derecedeki nokta (0° = tepe). */
export function pt(r: number, a: number): Point {
  const t = (a * Math.PI) / 180
  return [+(r * Math.sin(t)).toFixed(2), +(-r * Math.cos(t)).toFixed(2)]
}

/** Gün içindeki dakikanın 12 saatlik kadrandaki açısı. */
export const angS = (m: number): number => ((((m % 720) + 720) % 720) / 720) * 360

/** `m1`'den `m2`'ye (dakika) `r` yarıçaplı yay (SVG yolu). */
export function arcS(r: number, m1: number, m2: number): string {
  const a1 = angS(m1)
  const sw = ((m2 - m1) / 720) * 360
  const [x1, y1] = pt(r, a1)
  const [x2, y2] = pt(r, a1 + sw)
  return `M${x1} ${y1}A${r} ${r} 0 ${sw > 180 ? 1 : 0} 1 ${x2} ${y2}`
}

/** Kadranda imlecin açısı → günün dakikası (08–20 tam tur; 08:00 = 240°). */
export function angleToMinute(ang: number): number {
  return 480 + ((((ang - 240) % 360) + 360) % 360) * 2
}

/** İmlecin kutuya göre açısı (0° tepe, saat yönü). */
export function pointerAngle(x: number, y: number, cx: number, cy: number): number {
  const a = (Math.atan2(x - cx, -(y - cy)) * 180) / Math.PI
  return (a + 360) % 360
}

/** İki açı birbirine `within` dereceden yakın mı (çevrimsel). */
export const near = (a: number, z: number, within = 38): boolean =>
  Math.abs(((a - z + 540) % 360) - 180) < within

/**
 * Şeridin yarıçapı ve kalınlığı: bant (merkez `r`, kalınlık `w`) aynı anda süren iş sayısına
 * bölünür; tek işte bant olduğu gibi.
 */
export function laneGeom(x: { lane?: number; lanes?: number }, r: number, w: number): Point {
  if (!x.lanes || x.lanes < 2) return [r, w]
  const band = w + 4
  const lw = band / x.lanes - 1.5
  const l = Math.min(x.lane ?? 0, x.lanes - 1)
  return [r + band / 2 - (l + 0.5) * (band / x.lanes), lw]
}

/** Paletin durakları (rgb) boyunca `t` (0–1) noktasındaki renk. */
/** Duraklar arasında `t` (0–1) noktasının rengi (rgb dizisi). */
export function palRgb(pal: number[][], t: number): number[] {
  if (pal.length < 2) return pal[0] ?? [0, 0, 0]
  const x = Math.max(0, Math.min(1, t)) * (pal.length - 1)
  const i = Math.min(pal.length - 2, Math.floor(x))
  const f = x - i
  return pal[i].map((v, k) => Math.round(v + (pal[i + 1][k] - v) * f))
}

export function palAt(pal: number[][], t: number): string {
  if (!pal.length) return "currentColor"
  return `rgb(${palRgb(pal, t).join(",")})`
}
