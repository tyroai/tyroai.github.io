// Duvar: dört iş gerçek ölçüsünün oranıyla aynı duvarda asılı. Kamera birine yaklaşır, ortamı yanında belirir. Birim: dosyadaki piksel.
export const KINDS = ["cover", "post", "background", "avatar"]
/** İşlerin yeri [x, y, w, h] ve kameranın kadrajı (ortamıyla) */
const WIDE = {
  cover: { at: [168, 40, 1584, 396], see: [148, 20, 1624, 820] }, post: { at: [2130, 100, 1200, 1200], see: [2090, -140, 1280, 1570] },
  background: { at: [0, 1010, 1920, 1080], see: [-30, 980, 1980, 1140] }, avatar: { at: [2130, 1510, 800, 800], see: [2090, 1450, 1560, 920] }, all: [-40, -60, 3420, 2390],
}
const TALL = {
  cover: { at: [168, 0, 1584, 396], see: [148, -20, 1624, 780] }, post: { at: [360, 600, 1200, 1200], see: [330, 350, 1260, 1570] },
  background: { at: [0, 2010, 1920, 1080], see: [-30, 1980, 1980, 1140] }, avatar: { at: [560, 3300, 800, 800], see: [530, 3240, 860, 1760] }, all: [-40, -130, 2000, 4290],
}
export const layout = (phone) => (phone ? TALL : WIDE)
/** Kutuyu sahnenin boş alanına sığdır → { k, x, y } */
export function frame(box, w, h, pad) {
  const [bx, by, bw, bh] = box, fw = w - pad.l - pad.r, fh = h - pad.t - pad.b, k = Math.min(fw / bw, fh / bh)
  return { k, x: pad.l + (fw - bw * k) / 2 - bx * k, y: pad.t + (fh - bh * k) / 2 - by * k }
}
/** Ekrandaki noktaya en yakın iş */
export function nearest(map, cam, x, y) {
  const wx = (x - cam.x) / cam.k, wy = (y - cam.y) / cam.k, far = (id) => { const [a, b, w, h] = map[id].at; return Math.hypot(a + w / 2 - wx, b + h / 2 - wy) }
  return KINDS.reduce((a, id) => (far(id) < far(a) ? id : a))
}
/** Ok yönünde komşu iş */
export function neighbour(map, id, dx, dy) {
  const mid = (q) => { const [a, b, w, h] = map[q].at; return [a + w / 2, b + h / 2] }, [x, y] = mid(id)
  return KINDS.filter((q) => q !== id).map((q) => { const [a, b] = mid(q), u = a - x, v = b - y; return { q, ok: u * dx + v * dy > Math.abs(u * dy) * 0.6 + Math.abs(v * dx) * 0.6, d: Math.hypot(u, v) } }).filter((n) => n.ok).sort((a, b) => a.d - b.d)[0]?.q ?? null
}
