// Bugün yapılacaklar: dünyadan hesaplanan işler. Düğme işi yapar, bildirimden geri alınır; biten iş listeden düşer.
import { Button, Face, go, money, num, pct, toast } from "@tyro/ui"
import { Icon } from "@tyro/ui"
import Invoice01Icon from "@hugeicons/core-free-icons/Invoice01Icon"
import Coins01Icon from "@hugeicons/core-free-icons/Coins01Icon"
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon"
import UserAdd01Icon from "@hugeicons/core-free-icons/UserAdd01Icon"
import { advance, approve, bestGap, candidates, dealer, dealers, ending, fading, LAST, openDealer, park, payments, payoutDesk, planVisit, remind, renewals, renewContract, riskCluster, STAGES, view } from "@/state/index.js"
import { Shop } from "./marks.jsx"

const Sign = ({ of, t }) => <i className="fr-tur" data-t={t} style={{ width: 38, height: 38, borderRadius: "28%" }}><Icon of={of} size={19} /></i>
const front = (id) => { const d = dealer(id); return <Shop m={d?.mood} front={d?.front} s={40} /> }
const did = (text, undo) => toast(text, { undo })
/** [{ id, kind: para | yenileme | bayi | buyume, mark, name, text, value, tone, label, run, open }] */
export function jobsNow() {
  const own = view.get().dealer, out = [], c = riskCluster(), f = fading(), e = ending(), g = bestGap(), desk = payoutDesk(LAST), late = renewals({ to: -1 }).filter((r) => !r.reminded), slow = candidates().filter((x) => x.late), bills = payments({ fatura: 0, bill: "kesilmedi" }), sum = (xs, k) => xs.reduce((s, x) => s + x[k], 0)
  if (!own && desk.ready.length) out.push({ id: "onay", kind: "para", mark: <Sign of={Coins01Icon} t="ziyaret" />, name: `${num(desk.ready.length)} hakediş onay bekliyor`, text: "Hesabı temiz, itirazı yok", value: money(sum(desk.ready, "net")), label: "Onayla", run: () => did(`${desk.ready.length} hakediş onaylandı`, approve(desk.ready.map((r) => r.id))), open: () => go("hakedis") })
  if (late.length) out.push({ id: "geciken", kind: "yenileme", mark: <Sign of={RefreshIcon} t="egitim" />, name: `${num(late.length)} yenileme gecikti`, text: "Hoşgörü süresi doluyor", value: money(sum(late, "amount")), tone: "kotu", label: "Hatırlat", run: () => did(`${late.length} işletmeye hatırlatıldı`, remind(late.map((r) => r.id))), open: () => go("yenileme", { gorunum: "liste", durum: "gecikti" }) })
  if (c) out.push({ id: `obek-${c.dealer}`, kind: "yenileme", mark: front(c.dealer), name: c.name, text: `${c.n} yenileme aynı haftada`, value: `${money(c.risk)} riskte`, tone: "uyari", label: "Hatırlat", run: () => did(`${c.todo.length} işletmeye hatırlatıldı`, remind(c.todo)), open: () => openDealer(c.dealer, "musteriler") })
  if (f) out.push({ id: `nabiz-${f.id}`, kind: "bayi", mark: front(f.id), name: f.name, text: `Satış üç ayda ${pct(f.salesDrop)} düştü`, value: `${f.score} puan`, tone: "kotu", label: "Ziyaret planla", run: () => did(`${f.repName} yola çıkıyor`, planVisit(f.id, { kind: "Kurtarma" })), open: () => openDealer(f.id) })
  for (const r of own ? [] : desk.decide.slice(0, 2)) out.push({ id: `karar-${r.id}`, kind: "para", mark: front(r.dealer), name: r.name, text: r.status === "itiraz" ? "Hakedişe itiraz etti" : r.hold ? "Hakediş incelemede" : `İade kesintisi olağanın ${Math.round(r.times)} katı`, value: money(r.dispute?.amount ?? r.claw), tone: "uyari", label: "Karar ver", run: () => go(`hakedis/${r.month}/${r.dealer}`), open: () => go(`hakedis/${r.month}/${r.dealer}`) })
  if (e && e.id !== f?.id) out.push({ id: `sozlesme-${e.id}`, kind: "bayi", mark: front(e.id), name: e.name, text: "Sözleşmesi bitiyor", value: `${e.contract} gün`, tone: "uyari", label: "Üç yıl uzat", run: () => did("Sözleşme uzadı", renewContract(e.id)), open: () => openDealer(e.id) })
  if (g) { const last = g.candidate.stage >= STAGES.length - 1; out.push({ id: `bosluk-${g.province.plate}`, kind: "buyume", mark: <Face name={g.candidate.name} size={38} />, name: g.candidate.name, text: `${g.province.name} için uygun, orada bayi yok`, value: `${g.candidate.fit.score} uyum`, tone: "iyi", label: last ? "Bayiyi aç" : "İlerlet", run: () => did(last ? "Yeni bayi açıldı" : `${STAGES[g.candidate.stage + 1].label} adımına geçti`, advance(g.candidate.id)), open: () => go(`adaylar/${g.candidate.id}`) }) }
  if (slow.length) out.push({ id: "aday", kind: "buyume", mark: <Sign of={UserAdd01Icon} t="toplanti" />, name: `${num(slow.length)} aday yerinde sayıyor`, text: "Adımın süresi doldu", value: "", label: "Listeyi aç", run: () => go("adaylar", { gorunum: "liste", gec: 1 }), open: () => go("adaylar", { gorunum: "liste", gec: 1 }) })
  if (bills.length) out.push({ id: "fatura", kind: "para", mark: <Sign of={Invoice01Icon} t="telefon" />, name: `${num(bills.length)} faturası kesilmemiş tahsilat`, text: "Son bir hafta", value: "", label: "Listeyi aç", run: () => go("tahsilat", { gorunum: "liste", fatura: "kesilmedi" }), open: () => go("tahsilat", { gorunum: "liste", fatura: "kesilmedi" }) })
  const q = park().quiet; if (q) { const d = [...dealers()].sort((a, b) => b.quiet - a.quiet)[0]; out.push({ id: "sessiz", kind: "bayi", mark: front(d.id), name: `${d.name}: ${d.quiet} sessiz cihaz`, text: `Ağda ${num(q)} cihaz 30 gündür veri göndermiyor`, value: "", label: "Listeyi aç", run: () => go("musteriler", { gorunum: "cihazlar", durum: "sessiz", bayi: d.id }), open: () => openDealer(d.id) }) }
  return out
}
export const KINDS_OF = [{ id: "para", label: "Para" }, { id: "yenileme", label: "Yenileme" }, { id: "bayi", label: "Bayi" }, { id: "buyume", label: "Büyüme" }]
export const Jobs = ({ list, n = 99, big }) => list.length ? <ul className="fv-jobs" data-big={big || undefined}>{list.slice(0, n).map((j) => <li key={j.id} data-light={`is-${j.id}`}><button type="button" className="fv-job-go" onClick={j.open}>{j.mark}<span><b>{j.name}</b><small>{j.text}</small></span></button><em data-t={j.tone}>{j.value}</em><Button size="sm" onClick={j.run}>{j.label}</Button></li>)}</ul> : <p className="fr-bos">Bugün bakılacak iş kalmadı</p>
