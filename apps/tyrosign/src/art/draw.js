// Üretken sanat: aynı aile + tohum + palet + ölçü her zaman aynı eser. Aileler light.js ve matter.js'te.
import { rng } from "@tyro/ui"
import { pal } from "../brand/palettes.js"
import { demet, halka, takimyildiz } from "./light.js"
import { cini, dalga, dokuma, murekkep, topografya } from "./matter.js"
import { grain } from "./util.js"

const FAMILY = { dalga, halka, dokuma, murekkep, demet, cini, topografya, takimyildiz }
export const ARTS = [["dalga", "Dalga"], ["halka", "Halka"], ["dokuma", "Dokuma"], ["murekkep", "Mürekkep"], ["demet", "Işık demeti"], ["cini", "Çini"], ["topografya", "Topoğrafya"], ["takimyildiz", "Takımyıldız"]].map(([id, label]) => ({ id, label }))

/** Yazının geleceği bölge: eser oraya doğru zeminin rengine çekilir. Kenara değen taraf kenara kadar temizdir. */
function hush(c, q, p, w, h) {
  const k = c.getTransform().a || 1, soft = Math.min(w, h) * 0.34, e = 0.02, far = 4 * (w + h)
  const x0 = q.x <= e ? -soft * 2 : q.x * w, y0 = q.y <= e ? -soft * 2 : q.y * h, x1 = q.x + q.w >= 1 - e ? w + soft * 2 : (q.x + q.w) * w, y1 = q.y + q.h >= 1 - e ? h + soft * 2 : (q.y + q.h) * h
  c.save(); c.shadowColor = p.ground; c.shadowOffsetX = far * k; c.fillStyle = "#000"
  for (const [b, o] of [[soft * 1.5, 0], [soft * 0.8, soft * 0.2]]) { c.shadowBlur = b * k; c.fillRect(x0 - far - o, y0 - o, x1 - x0 + 2 * o, y1 - y0 + 2 * o) }
  c.restore()
}
/**
 * Tuvale çiz (0,0)-(w,h). kind: aile · seed: tohum metni · palette: palet kimliği · dark: koyu karşılık
 * from: { x, y, r } (0..1) ışık demetinin çıktığı kürenin yeri ve kısa kenara göre yarıçapı
 * quiet: { x, y, w, h } (0..1) yazı gelecek bölge, orada eser zemine doğru söner · ground:false → saydam zemin
 */
export function drawArt(ctx, { kind = "demet", seed = "tyro", palette = "muhur", w, h, dark = false, quiet = null, ground = true, from = null }) {
  const p = pal(palette, dark), r = rng(`eser:${kind}:${seed}`)
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip()
  if (ground) { ctx.fillStyle = p.ground; ctx.fillRect(0, 0, w, h) }
  ctx.lineCap = "round"
  ctx.save(); (FAMILY[kind] ?? demet)(ctx, r, p, w, h, seed, from); ctx.restore()
  if (quiet) hush(ctx, quiet, p, w, h)
  grain(ctx, w, h, dark)
  ctx.restore()
}
const urls = new Map()
/** Eser → JPEG data adresi (önbellekli). SVG içine `<image href>` ile gömülür. Ölçü w×h piksel. */
export function artUrl(o) {
  const k = JSON.stringify([o.kind, o.seed, o.palette, o.w, o.h, !!o.dark, o.quiet, o.from])
  if (!urls.has(k)) {
    if (urls.size > 240) urls.delete(urls.keys().next().value)
    const c = document.createElement("canvas"); c.width = o.w; c.height = o.h
    drawArt(c.getContext("2d", { willReadFrequently: true }), o)
    urls.set(k, c.toDataURL("image/jpeg", 0.88))
  }
  return urls.get(k)
}
