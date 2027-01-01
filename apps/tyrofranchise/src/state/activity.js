// Aktiviteler: ziyaret, telefon, e-posta, toplantı, eğitim. Ziyaretler bayinin kendi kaydından, gerisi tohumdan; bayinin durumuna uyar.
import { hash, rng } from "@tyro/ui/lib/rng.js"
import { person } from "@tyro/world/people.js"
import { SET } from "../data/sets.js"
import { dateOf, monthDate, NOW, offsetOf } from "../data/time.js"
import { workday } from "../data/world.js"
import { dealers } from "./dealers.js"
import { memo } from "./store.js"

export const KINDS = { ziyaret: { label: "Ziyaret" }, telefon: { label: "Telefon" }, toplanti: { label: "Toplantı" }, eposta: { label: "E-posta" }, egitim: { label: "Eğitim" } }
const SAY = {
  telefon: { iyi: ["Yeni tabela için ölçü istendi.", "Ocak hedefi konuşuldu, rahat.", "İki yeni müşteri görüşmesi sıcak."], kotu: ["Yenileme aramaları aksıyor, liste istendi.", "Satışçı ayrılmış, yerine bakılıyor.", "Fiyat itirazı çoğalmış."] },
  toplanti: { iyi: ["Üç aylık plan onaylandı.", "Vitrin yenilemesi için bütçe ayrıldı.", "Komşu ilçe için ortak tanıtım konuşuldu."], kotu: ["Kurtarma planı çıkarıldı, haftalık takip.", "Hedef aşağı çekildi, nedeni yazıldı.", "Borç ve prim birlikte ele alındı."] },
  eposta: { iyi: ["Kampanya görselleri gönderildi.", "Yeni fiyat listesi iletildi.", "Teşekkür notu gönderildi."], kotu: ["Geciken yenileme listesi gönderildi.", "Eğitim tarihleri yeniden gönderildi.", "İtiraz belgeleri istendi."] },
  egitim: { iyi: ["Satış eğitimi tamamlandı.", "Kurulum sınavı geçildi."], kotu: ["Eğitime katılım yarıda kaldı.", "Destek eğitimi tekrarlanacak."] },
}
/** Yeniden eskiye: [{ id, dealer, dealerName, kind, label, day, date, hour, who, whoName, text, score }] · { dealer, kind, who } ile süzülür */
export const activities = memo(({ dealer, kind, who } = {}) => {
  const out = []
  for (const d of dealers()) {
    if ((dealer && d.id !== dealer) || d.age <= 0) continue
    const r = rng(`${SET.seed}akis:${d.id}`), low = d.mood === "sonuyor" || (d.growth ?? 0) < -0.01, n = Math.min(14, 3 + Math.round(d.live / 26) + (low ? 3 : 0))
    for (const v of d.visits) out.push({ id: v.id, d, kind: "ziyaret", day: v.day, who: v.who, text: v.note, score: v.score })
    for (let i = 0, at = -r.int(0, low ? 5 : 12); i < n && at > -Math.min(d.age, 240); i++, at -= r.int(3, 23)) {
      const k = r.weighted([["telefon", 6], ["eposta", 4], ["toplanti", 3], ["egitim", 1]])
      out.push({ id: `k-${d.i}-${i}`, d, kind: k, day: workday(at), who: d.rep, text: r.pick(SAY[k][low && r.chance(0.75) ? "kotu" : "iyi"]) })
    }
  }
  return out.filter((x) => (!kind || x.kind === kind) && (!who || x.who === who)).map(({ d, ...x }) => ({ ...x, dealer: d.id, dealerName: d.name, label: KINDS[x.kind].label, date: dateOf(x.day), hour: `${String(9 + (hash(x.id) % 9)).padStart(2, "0")}:${["00", "15", "30", "45"][(hash(x.id) >>> 5) % 4]}`, whoName: person(x.who)?.name ?? "" })).sort((a, b) => b.day - a.day || (a.hour < b.hour ? 1 : -1))
}, ["paid", "grace", "gone", "visits", "opened", "cand", "tier", "target", "contract"])

/** Bayinin kişileri: sahibi ve ekibi, iletişim bilgileriyle */
export function peopleOf(d) {
  const tel = (k) => { const h = hash(`${SET.seed}tel:${k}`); return `+90 555 010 ${10 + (h % 90)} ${String((h >>> 8) % 100).padStart(2, "0")}` }
  return [{ id: `s-${d.id}`, name: d.owner, role: "Bayi sahibi", phone: d.phone, mail: d.mail, done: null }, ...d.team.map((m, k) => ({ id: m.id, name: m.name, role: m.role, phone: tel(m.id), mail: `ekip${k + 1}.${d.mail}`, done: m.done }))]
}
/** Bayinin hikâyesi: açılış, eşikler, en iyi ay, sözleşme: [{ day, date, title, kind }] yeniden eskiye */
export function storyOf(d, pulse) {
  const out = [{ day: d.opened, title: "Bayi açıldı", kind: "acilis" }], best = pulse.reduce((a, b) => (b.ciro > a.ciro ? b : a), pulse[0])
  for (const k of [25, 50, 100, 150, 200]) { const m = pulse.findIndex((x, i) => i > 0 && x.live >= k && pulse[i - 1].live < k); if (m > 0) out.push({ day: offsetOf(monthDate(m)) + 20, title: `${k}. abonelik`, kind: "esik" }) }
  if (best?.ciro > 0 && best.m < NOW) out.push({ day: offsetOf(monthDate(best.m)) + 27, title: "En yüksek ciro ayı", kind: "zirve", v: best.ciro })
  for (const v of d.visits) out.push({ day: v.day, title: `${v.kind} ziyareti, ${v.score} puan`, kind: "ziyaret" })
  if (d.contract > 0) out.push({ day: d.contract, title: "Sözleşme bitişi", kind: "sozlesme" })
  return out.filter((x) => x.day <= 0 || x.kind === "sozlesme").sort((a, b) => b.day - a.day).map((x) => ({ ...x, date: dateOf(x.day) }))
}
