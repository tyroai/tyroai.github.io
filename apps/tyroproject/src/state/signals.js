// TYRO'nun gördükleri: hepsi plandan hesaplanır, yazıyla değil sayıyla. İçgörüler, Sunum'un kararları ve Sor aynı listeyi okur.
import { derive } from "./derive.js"
import { MEMBER, PROJECT } from "./build.js"
import { when } from "./calendar.js"
import { balance, heir } from "./balance.js"
import { moveSeg, moveStone } from "./moves.js"

const pc = (v) => `%${Math.round(v * 100)}`
const cache = new WeakMap()
/**
 * signals(durum) → [{ id, kind: "sikisan"|"kayan"|"kapasite"|"kopan", tone, page, light: hedef adı, p?, pr?, stone?, text (≤12 sözcük), brief: [ad, olgu] (Sunum),
 *   fix: { label, done, apply: (durum) → yeni durum } | null }]
 */
export function signals(s) {
  if (cache.has(s)) return cache.get(s)
  const D = derive(s), out = []
  // 1. En ağır kabarma
  const hot = D.bulges().filter((b) => b.over >= 30).sort((a, b) => b.over - a.over).find((b) => !D.leavesOf(b.p).some((l) => l.d0 <= b.w1 * 7 + 4 && l.d1 >= b.w0 * 7))
  if (hot) {
    const b = balance(s, { only: hot.p }), m = b.moves[0]
    out.push({ id: `sikisan-${hot.id}`, kind: "sikisan", tone: "bad", page: "ekip", light: `kisi-${hot.p}`, p: hot.p, w0: hot.w0, w1: hot.w1, brief: [MEMBER.get(hot.p).first, `${hot.weeks} hafta ${pc(hot.peak)} dolu`], text: `${MEMBER.get(hot.p).first} ${when(hot.w0 * 7)} haftasından itibaren ${hot.weeks} hafta ${pc(hot.peak)} dolu.`,
      fix: m && { label: m.to !== hot.p ? `${MEMBER.get(m.to).first} devralsın` : "Haftayı ertele", done: `${PROJECT.get(m.pr).name}: ${b.moves.length} atama değişti`, moves: b.moves, apply: (x) => balance(x, { only: hot.p }).state } })
  }
  // 2. İzin yüzünden kopan yol
  const cut = D.broken()[0]
  if (cut) {
    const parts = cut.segs.map((id) => ({ id, part: [Math.max(0, cut.w0), cut.w1] })), who = heir(s, parts[0].id, parts[0].part), wait = cut.waits[0]
    out.push({ id: `kopan-${cut.leave.id}-${cut.pr}`, kind: "kopan", tone: "bad", page: "ekip", light: `kisi-${cut.p}`, p: cut.p, pr: cut.pr, w0: cut.w0, w1: cut.w1, cut, brief: [PROJECT.get(cut.pr).name, `${MEMBER.get(cut.p).first} izinde, ${cut.days} gün gecikir`], text: `${MEMBER.get(cut.p).first} izindeyken ${PROJECT.get(cut.pr).name} ${cut.days} gün${wait ? `, ${PROJECT.get(wait.pr).name} ${wait.days} gün` : ""} gecikiyor.`,
      fix: who && { label: `${MEMBER.get(who.p).first} devralsın`, done: `İzin haftaları ${MEMBER.get(who.p).first} üzerinde`, apply: (x) => parts.reduce((z, q) => moveSeg(z, q.id, { to: who.p, part: q.part }), x) } })
  }
  // 3. Kapasitesiz başlayacak proje
  const gap = D.live().map((p) => p.gap).filter((g) => g && g.ratio > 0.12).sort((a, b) => b.short - a.short)[0]
  if (gap) out.push({ id: `kapasite-${gap.pr}`, kind: "kapasite", tone: "warn", page: "projeler", light: "bosluk", pr: gap.pr, gap, brief: [PROJECT.get(gap.pr).name, `işin ${pc(gap.ratio)} kadarı sahipsiz`], text: `${PROJECT.get(gap.pr).name} başlarken gereken işin ${pc(gap.ratio)} kadarı sahipsiz.`,
    fix: gap.best ? { label: `${gap.best} hafta ertele`, done: `${PROJECT.get(gap.pr).name} ${gap.best} hafta ertelendi`, apply: (x) => derive(x).gapFix(gap.pr) ?? x } : null })
  // 4. En çok kayan ve yine kayacak taş
  const stone = D.stones().filter((t) => !t.done && t.slips >= 2 && t.late > 0.2).sort((a, b) => b.slips - a.slips || b.late - a.late)[0]
  if (stone) out.push({ id: `kayan-${stone.id}-${stone.trail.length}`, kind: "kayan", tone: stone.late > 0.5 ? "bad" : "warn", page: "taslar", light: `tas-${stone.id}`, pr: stone.pr, stone: stone.id, brief: [stone.name, `${stone.slips} kez ertelendi, yine gecikme olasılığı ${pc(stone.late)}`], text: `${PROJECT.get(stone.pr).name}, ${stone.name} ${stone.slips === 2 ? "iki" : stone.slips} kez ertelendi; yine gecikme olasılığı ${pc(stone.late)}.`,
    fix: stone.p80 > stone.d ? { label: `Tarih ${when(stone.p80)}`, done: `${stone.name}: ${when(stone.p80)}`, apply: (x) => moveStone(x, stone.id, stone.p80, "Gerçekçi tarih").state } : null })
  cache.set(s, out)
  return out
}
