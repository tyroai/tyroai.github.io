// Bayraklar: taşın adı suyun üstünde, direği taşa iner. Yazılar birbirine, direkler yazılara değmez.
const LIFT = 34, STEP = 40, ROWS = 4, TALL = 31
let pen
/** Adın ekrandaki eni, direk payıyla */
export function wide(name) {
  pen ??= document.createElement("canvas").getContext("2d")
  pen.font = '540 12.5px "Onest Variable", sans-serif'
  return Math.ceil(pen.measureText(name).width) + 12
}
const touch = (a, b) => a.l < b.r + 8 && b.l < a.r + 8 && a.y < b.y + TALL + 2 && b.y < a.y + TALL + 2
/** a'nın direği b'nin yazısının içinden geçiyor mu (aynı günün taşları tek direği paylaşır) */
const pierce = (a, b) => a.y < b.y + TALL && a.foot > b.y && (b.left ? a.x < b.x - 3 && a.x > b.l - 5 : a.x > b.x + 3 && a.x < b.r + 5)
/**
 * En alçak diziliş. xs: [{ t, x: direk, base: suyun kıyısı, foot: taş, w: yazının eni }] · L: sahnenin eni · clear: sol üstte boş kalacak yer [en, boy]
 * → aynı liste, her birinde { row: kaçıncı basamak, left: yazı direğin solunda } · sığmıyorsa null
 */
export function hoist(xs, { L, clear }) {
  const list = [...xs].sort((a, b) => b.x - a.x)
  let best = null
  const go = (i, put, cost) => {
    if (best && cost >= best.cost) return
    if (i === list.length) { best = { cost, put }; return }
    const s = list[i]
    for (let row = 0; row < ROWS; row++) for (const left of [false, true]) {
      const y = s.base - LIFT - row * STEP, q = { ...s, row, left, y, l: left ? s.x - s.w : s.x, r: left ? s.x : s.x + s.w }
      if (y < 12 || q.l < 6 || q.r > L - 6 || (clear && q.l < clear[0] && y < clear[1]) || put.some((p) => touch(p, q) || pierce(p, q) || pierce(q, p))) continue
      go(i + 1, [...put, q], cost + row + (left ? 0.7 : 0))
    }
  }
  go(0, [], 0)
  return best?.put ?? null
}
