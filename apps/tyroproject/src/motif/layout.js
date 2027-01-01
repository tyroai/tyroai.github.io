// Duvarın yerleşimi: zaman ekseni ve sütunlar. En = haftalık saat, boy = süre; alan bu yüzden tam olarak efordur.
import { clamp } from "@tyro/ui"
import { measure } from "./measure.js"

const KEY = { tarih: (p) => p.finish.p80, risk: (p) => -p.risk.v, butce: (p) => -p.budget.ratio }
/** { from, to } hafta: bütün kilimleri ve tahmin uçlarını içine alır */
export function spanOf(D) {
  const all = D.projects(), late = D.live().map((p) => p.finish.p90 / 7)
  return { from: Math.min(...all.map((p) => p.w0)) - 0.4, to: Math.max(...late) + 1.6 }
}
/**
 * box: { along: zaman ekseninin boyu, head, foot (zaman ekseninde boşluk), left, right, across: sütunların boyu, squeeze: merceğe kalan boy | null, phone }
 * → { items: [{ m, x, w, z }], pos(hafta), wk, height }
 */
export function layout(D, sort, box) {
  const span = spanOf(D), wk = (box.along - box.head - box.foot) / (span.to - span.from), pos = (w) => box.head + (w - span.from) * wk
  const live = [...D.live()].sort((a, b) => KEY[sort](a) - KEY[sort](b)), done = D.projects().filter((p) => p.state === "bitti").sort((a, b) => a.end - b.end)
  // Biten kilim, henüz başlamamış olanın üstündeki boş duvara asılır
  const cols = live.map((p) => ({ all: [p] })), clear = box.phone ? 7 : Math.max(7, 62 / wk) // altındakinin adına yer kalsın
  for (const p of done) { const c = cols.find((q) => q.all.length === 1 && q.all[0].w0 - p.w1 > clear); if (c) c.all.push(p); else cols.push({ all: [p] }) }
  for (const c of cols) c.need = Math.max(...c.all.map((p) => measure(D, p.id).width))
  const gap = box.phone ? 34 : 18, room = box.across - gap * (cols.length - 1), total = cols.reduce((s, c) => s + c.need, 0)
  const k = box.phone ? 0.94 : clamp(room / total, 0.7, 2.3), used = total * k + gap * (cols.length - 1), slack = box.phone ? 0 : (box.across - used) / Math.max(1, cols.length - 1)
  const items = []
  let x = box.left
  cols.forEach((c, i) => {
    const cw = c.need * k
    for (const p of c.all) { const m = measure(D, p.id), w = Math.max(box.phone ? 30 : 18, m.width * k); items.push({ m, w, x: x + (cw - w) / 2, z: 10 + i }) }
    x += cw + gap + slack
  })
  const end = x - gap - slack
  // Mercek açıkken kilimler çubukta sola toplanır, üst üste gelir
  if (box.squeeze) { const f = Math.min(1, (box.squeeze - 40) / (box.across - 40)); for (const it of items) it.x = box.left + (it.x - box.left) * f }
  return { items, pos, wk, span, size: end }
}
