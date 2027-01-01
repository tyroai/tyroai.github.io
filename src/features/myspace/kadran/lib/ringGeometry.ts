/**
 * Kürenin halka menüsü: pasta dilimlerinin SVG yolu ve etiket noktası. Birimler halka kutusunun
 * viewBox'ı (-50..50, merkez küre); açılar saat 12'den saat yönünde, ilk dilimin ortası `start`
 * derecede (varsayılan 0; bir dilimi alta oturtmak için `startFor`). Dilimler arasında sabit enli
 * boşluk (yan kenarlar bölücüye paralel), köşeler `corner` kadar yuvarlak: yol köşe payı kadar içeriden
 * çizilir, aynı renkli `stroke-linejoin: round` çizgisi (eni 2 × corner) onu tam ölçüye büyütür.
 */
export interface RingShape {
  outer: number
  inner: number
  gap: number
  corner: number
}

export interface Point {
  x: number
  y: number
}

export const RING: RingShape = { outer: 49, inner: 25.5, gap: 2.4, corner: 3 }

/** Ortadaki dairenin (hub) yarıçapı: halkanın iç kenarından bir boşluk içeride. */
export const hubRadius = (g: RingShape = RING): number => g.inner - g.gap

const rad = (deg: number): number => (deg * Math.PI) / 180
const round = (n: number): number => Math.round(n * 100) / 100

/** i. dilimin orta açısı (derece, 12'den saat yönünde); ilk dilim `start` derecede. */
export function sliceAngle(i: number, n: number, start = 0): number {
  return n > 0 ? start + (360 / n) * i : 0
}

/** `anchor`. dilimin ortası saat 6'ya (180°) gelsin diye ilk dilimin açısı; çapa yoksa 0. */
export function startFor(anchor: number, n: number): number {
  if (n < 1 || anchor < 0 || anchor >= n) return 0
  return 180 - (360 / n) * anchor
}

// `deg` bölücüsüne paralel, ondan `o` kadar içerideki doğrunun R çemberiyle kesiştiği nokta.
// side 1: bölücünün saat yönündeki tarafı, -1: öteki tarafı.
function edgePoint(deg: number, r: number, o: number, side: 1 | -1): Point {
  const a = rad(deg)
  const t = Math.sqrt(Math.max(r * r - o * o, 0))
  return {
    x: t * Math.sin(a) + o * side * Math.cos(a),
    y: -t * Math.cos(a) + o * side * Math.sin(a),
  }
}

/** i. dilimin yolu (n dilim). Dilim yoksa boş. */
export function slicePath(i: number, n: number, start = 0, g: RingShape = RING): string {
  if (n < 1) return ""
  const span = 360 / n
  const a0 = sliceAngle(i, n, start) - span / 2
  const a1 = a0 + span
  const o = g.gap / 2 + g.corner
  const ro = g.outer - g.corner
  const ri = g.inner + g.corner
  const p1 = edgePoint(a0, ri, o, 1)
  const p2 = edgePoint(a0, ro, o, 1)
  const p3 = edgePoint(a1, ro, o, -1)
  const p4 = edgePoint(a1, ri, o, -1)
  const large = span > 180 ? 1 : 0
  const f = (p: Point): string => `${round(p.x)} ${round(p.y)}`
  return (
    `M${f(p1)}L${f(p2)}A${ro} ${ro} 0 ${large} 1 ${f(p3)}` +
    `L${f(p4)}A${ri} ${ri} 0 ${large} 0 ${f(p1)}Z`
  )
}

/** i. dilimin etiket (ve damla) noktası: halkanın orta çemberinde, dilimin ortası. */
export function labelPoint(i: number, n: number, start = 0, g: RingShape = RING): Point {
  const r = (g.inner + g.outer) / 2
  const a = rad(sliceAngle(i, n, start))
  return { x: round(r * Math.sin(a)), y: round(-r * Math.cos(a)) }
}
