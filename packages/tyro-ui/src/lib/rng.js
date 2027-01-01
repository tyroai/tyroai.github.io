// Tohumlu rastgele: aynı anahtar her açılışta aynı değeri verir. Demo verisi bununla üretilir.
export function hash(s) {
  let h = 2166136261
  const t = String(s)
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}
/** Akış üretici: const r = rng("bayi:12"); r(), r.int(1,6), r.pick([...]), r.gauss() */
export function rng(key) {
  let a = hash(key)
  const r = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  r.between = (x, y) => x + (y - x) * r()
  r.int = (x, y) => Math.floor(r.between(x, y + 1))
  r.pick = (list) => list[Math.floor(r() * list.length) % list.length]
  r.chance = (p) => r() < p
  r.gauss = (mean = 0, sd = 1) => mean + sd * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())
  /** ağırlıklı seçim: [["a", 3], ["b", 1]] */
  r.weighted = (pairs) => { let x = r() * pairs.reduce((s, p) => s + p[1], 0); for (const [v, w] of pairs) { x -= w; if (x <= 0) return v } return pairs[pairs.length - 1][0] }
  r.shuffle = (list) => { const o = [...list]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]] } return o }
  return r
}
