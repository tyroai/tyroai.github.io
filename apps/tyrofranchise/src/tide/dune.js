// Tahsilat kumulu: her ödeme bir tane, alanı tutarı. Gününe düşer, yığılır; kumulun sırtı tahsilat eğrisidir. İade edilen yer çizgisinin altına iner.
import { rng } from "@tyro/ui"
import { monthDate, NOW, offsetOf, payRow } from "@/state/index.js"

export const DAY0 = offsetOf(monthDate(0)), SPAN = -DAY0 + 1
export const xOf = (day, g) => g.x0 + ((day - DAY0 + 0.5) / SPAN) * (g.x1 - g.x0)
export const dayAt = (x, g) => Math.round(DAY0 - 0.5 + ((x - g.x0) / (g.x1 - g.x0)) * SPAN)

/** list: satır numaraları (yeniden eskiye) · on: Set | null (süzgeçten geçenler, alta oturur) · g: { w, x0, x1, base, room } → { no, x, y, r, tone, on, crest } */
export function pile(list, on, g, scale) {
  const n = list.length, out = { n, no: Int32Array.from(list), x: new Float32Array(n), y: new Float32Array(n), r: new Float32Array(n), tone: new Uint8Array(n), on: new Uint8Array(n) }
  const RES = 2, W = Math.ceil(g.w * RES) + 8, up = new Float32Array(W), down = new Float32Array(W), R = rng("kum"), k = scale ?? 1
  const drop = (i) => {
    const p = payRow(list[i]), back = p.state === "iade", h = back ? down : up, r = Math.max(0.55, Math.sqrt(p.gross) * k), cx = xOf(back ? offsetOf(p.refund) : p.day, g), wide = Math.max(3, r * 2.4)
    let best = Infinity, bx = cx
    for (let t = 0; t < 5; t++) {
      let x = cx + (R() - 0.5) * wide * 2
      for (let roll = 0; roll < 4; roll++) { // dokunduğu yerden yana yuvarlanır
        x = Math.max(g.x0 + r, Math.min(g.x1 - r * 0.4, x))
        let y = r, hit = x; for (let c = Math.max(0, Math.ceil((x - r) * RES)), b = Math.min(W - 1, Math.floor((x + r) * RES)); c <= b; c++) { const d = c / RES - x, v = h[c] + Math.sqrt(Math.max(0, r * r - d * d)); if (v > y) { y = v; hit = c / RES } }
        if (y < best) { best = y; bx = x }
        const d = hit - x; if (Math.abs(d) < r * 0.3) break
        x -= Math.sign(d) * (r - Math.abs(d) + 0.3); if (Math.abs(x - cx) > wide + 10) break
      }
    }
    for (let c = Math.max(0, Math.ceil((bx - r) * RES)), b = Math.min(W - 1, Math.floor((bx + r) * RES)); c <= b; c++) { const d = c / RES - bx; h[c] = best + Math.sqrt(Math.max(0, r * r - d * d)) }
    out.x[i] = bx; out.r[i] = r; out.y[i] = back ? g.base + 3 + best : g.base - best; out.on[i] = !on || on.has(list[i]) ? 1 : 0; out.tone[i] = back ? 2 : p.state === "isleniyor" ? 1 : 0
  }
  const turn = Array.from(list, (p, i) => [(Math.imul(p + 1, 2654435761) >>> 0), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]) // karışık sırayla düşer: her yer birlikte yükselir
  for (const pass of on ? [1, 0] : [1]) for (const i of turn) if (!on || (on.has(list[i]) ? 1 : 0) === pass) drop(i)
  // Sırt: kürenin üstünde gezdiği yumuşak çizgi
  const c = new Float32Array(Math.ceil(g.w) + 1), S = 9
  for (let x = 0; x < c.length; x++) { let m = 0, q = 0; for (let j = -S; j <= S; j++) { const i = (x + j) * RES; if (x + j > g.x0 + 2 && x + j < g.x1 - 2) { m += up[i]; q++ } } c[x] = g.base - m / Math.max(1, q) }
  for (let x = 1; x < c.length; x++) if (c[x] === g.base && x > g.x1 - S) c[x] = c[x - 1]
  out.crest = c
  // Derinlik: yüzeydeki tane ışık alır, dipteki karanlıkta kalır
  out.deep = new Uint8Array(n); for (let i = 0; i < n; i++) { const t = (out.y[i] - c[Math.max(0, Math.min(c.length - 1, Math.round(out.x[i] - 5)))]) / (g.room * 0.34); out.deep[i] = Math.max(0, Math.min(3, Math.floor(t * 4))) }
  return out
}
/** Tane ölçeği: en dolu ay sahnenin boyuna otursun */
export const scaleFor = (months, g) => { const top = Math.max(...months.map((m) => m.gross), 1); return Math.sqrt((((g.x1 - g.x0) / (NOW + 1)) * g.room * 0.84) / (Math.PI * top)) }

/** Kum tanesi damgaları: ışık sol üstten */
export function grains(c, dark, dpr) {
  const S = Math.round(18 * dpr), make = (hi, mid, lo, rim) => { const v = document.createElement("canvas"); v.width = v.height = S; const g = v.getContext("2d"), q = g.createRadialGradient(S * 0.34, S * 0.28, S * 0.02, S * 0.5, S * 0.5, S * 0.5); q.addColorStop(0, hi); q.addColorStop(0.36, mid); q.addColorStop(0.88, lo); q.addColorStop(1, rim ?? lo); g.fillStyle = q; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 0.5, 0, 7); g.fill(); return v }
  const ink = dark ? [["#ffffff", "#e6e6ee", "#8b8b9a", "#5d5d6b"], ["#ffffff", "#b9b9c6", "#64646f", "#42424d"], ["#d9d9e2", "#8c8c99", "#484853", "#32323b"], ["#aeaeba", "#666672", "#35353e", "#27272f"]] : [["#ffffff", "#73737f", "#26262f", c.light], ["#c9c9d3", "#41414c", "#15151b", "#4a2838"], ["#9a9aa8", "#2b2b34", "#0d0d12", "#2a1a22"], ["#7b7b88", "#1f1f26", "#07070a", "#150e12"]]
  return { ink: ink.map((x) => make(...x)), light: make("#ffffff", c.hi, c.light, c.light), bad: make("#ffe3dd", c.bad, c.bad), pale: dark ? make("#4a4a56", "#2b2b34", "#22222a") : make("#ffffff", "#ececf1", "#d9d9e1", "#cfcfd8") }
}
