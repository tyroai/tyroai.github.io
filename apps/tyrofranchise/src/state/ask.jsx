// Sor (⌘K): alan soruları seçicilerden cevaplanır; cevap önce çizim, sonra en çok 14 sözcük.
import EyeIcon from "@hugeicons/core-free-icons/EyeIcon"
import Location01Icon from "@hugeicons/core-free-icons/Location01Icon"
import PlayIcon from "@hugeicons/core-free-icons/PlayIcon"
import Store01Icon from "@hugeicons/core-free-icons/Store01Icon"
import UserAdd01Icon from "@hugeicons/core-free-icons/UserAdd01Icon"
import { Bars, fold, go, money, monthYear, num, Num, pct, Ring, signedPct, Spark, sum, toast } from "@tyro/ui"
import { REGIONS } from "@tyro/world"
import { bestGap, candidates, dealers, hollows, kpis, LAST, monthDate, NOW, openDealer, packages, payout, PAYOUT_STATES, payoutSeries, payoutTotals, renewals, RISK_DAYS, monthKey, planVisit, provinces, pulse, series, setQuery, tide, totalsAt, touchList, useSel, view } from "@/state/index.js"
import { pickDealer } from "@/state/dealerView.jsx"
import { visit } from "@/network/glance.js"
import { AshDays, LampRow, PayBar, PitRow } from "@/network/Sketch.jsx"

const HQ = ["Ege'de en iyi bayi", "Bu ay ne kaybediyorum", "Nereye bayi açalım", "Hakediş toplamı"], OWN = ["Bu ay ne kaybediyorum", "Hakediş toplamı", "Yenileme oranı", "Kaç aboneliğim var"]
const MONTHS = ["ocak", "subat", "mart", "nisan", "mayis", "haziran", "temmuz", "agustos", "eylul", "ekim", "kasim", "aralik"]
/** Aynı terazide yakın bayiler: aranan ortada kalmasın diye en çok altı */
const near = (list, n = 6) => list.slice(0, n)
const show = (d, text) => [{ page: "ag", at: `bayi-${d.id}`, before: visit({ dealer: d.id }), text }]
const ag = (q) => () => go("ag", q)

const best = (region) => {
  const all = dealers().filter((x) => (!region || x.region === region) && !x.fresh && x.breath != null).sort((a, b) => b.score - a.score), d = all[0]
  return d && { visual: <LampRow list={near(all)} pick={d.id} by={(x) => x.score} />, text: `${d.name}, ${d.city}: ${d.score} puan, ${num(d.live)} canlı abonelik.`, light: show(d, `${d.name} burada yanıyor.`), actions: [{ label: "Bayiyi aç", run: () => openDealer(d.id) }] }
}
const worst = (region) => {
  const all = dealers().filter((x) => (!region || x.region === region) && x.growth != null).sort((a, b) => a.growth - b.growth), d = all[0]
  return d && { visual: <LampRow list={near(all)} pick={d.id} format={(v) => signedPct(v - 1, 0)} by={(x) => 1 + x.growth} />, text: d.growth < 0 ? `${d.name} üç ayda ${pct(-d.growth)} küçüldü.` : `Küçülen bayi yok; en yavaşı ${d.name}.`, light: show(d, `${d.name}: ${signedPct(d.growth, 0)}.`), actions: [{ label: "Bayiyi aç", run: () => openDealer(d.id) }] }
}
const losing = () => {
  const k = kpis(), days = tide(0, 30)
  return { visual: <><Num v={k.risk30} kind="money" className="ty-big" /><AshDays days={days} label="30 günün kaçma riski" /></>, text: `30 günde kaçabilir; son 30 günde ${num(k.lost30)} abonelik gitti.`, light: [{ page: "ag", at: "ag-harita", before: () => { visit({})(); setQuery({ olcu: "kayip" }) }, text: "Kül sütunlar son 30 günde kaçanlar." }], actions: [{ label: "Gelgiti aç", run: () => go("yenileme") }] }
}
const where = () => {
  const g = bestGap(), list = hollows().slice(0, 3)
  if (!list.length) return null
  const p = g?.province ?? list[0]
  return { visual: <PitRow list={list.some((x) => x.plate === p.plate) ? list : [p, ...list.slice(0, 2)]} pick={p.plate} dot={g?.candidate} />, text: g ? `${p.name}: ${money(p.worth)} yıllık boşluk, ${g.candidate.name} uygun.` : `${p.name}: ${money(p.worth)} yıllık boşluk, uygun aday yok.`, light: [{ page: "ag", at: `il-${p.plate}`, before: visit({ plate: p.plate }), text: `${p.name} boş: ${num(p.gap)} işletme bekliyor.` }], actions: [g ? { label: "Adayı aç", run: () => go(`adaylar/${g.candidate.id}`) } : { label: "Adaylar", run: () => go("adaylar") }] }
}
const pay = () => {
  const t = payoutTotals(LAST), past = payoutSeries().slice(0, -1).map((x) => x.net)
  return { visual: <><Num v={t.net} kind="money" className="ty-big" /><PayBar t={t} /><Spark data={past} /></>, text: view.get().dealer ? `${monthYear(monthDate(LAST))} hakedişi.` : `${monthYear(monthDate(LAST))}: ${num(t.n)} bayi, ${num(t.waiting)} hakediş bekliyor.`, actions: [{ label: "Hakedişi aç", run: () => go("hakedis") }] }
}
/** Bayi adı geçen para ve yenileme soruları o bayiyle cevaplanır */
const payOf = (d) => {
  const p = payout(`${d.id}:${monthKey(LAST)}`)
  return p ? { visual: <><Num v={p.net} kind="money" className="ty-big" /><PayBar t={p} /><Spark data={payoutSeries(d.id).slice(0, -1).map((x) => x.net)} /></>, text: `${d.name}, ${monthYear(monthDate(LAST))}: ${PAYOUT_STATES[p.status].label.toLocaleLowerCase("tr")}.`, actions: [{ label: "Hakedişi aç", run: () => go(`hakedis/${p.month}/${d.id}`) }] } : { text: `${d.name} için kapanmış hakediş yok.` }
}
const losingOf = (d) => {
  const list = renewals({ to: RISK_DAYS, dealer: d.id }), risk = sum(list, (r) => r.amount * r.risk)
  return list.length ? { visual: <Num v={risk} kind="money" className="ty-big" />, text: `${d.name}: ${RISK_DAYS} günde ${num(list.length)} yenilemeden kaçabilecek tutar.`, light: show(d, `${d.name} burada.`), actions: [{ label: "Yenilemeleri aç", run: () => go("yenileme", { sec: list.map((r) => r.s.toString(36)).join(".") }) }] } : { text: `${d.name} için ${RISK_DAYS} günde bekleyen yenileme yok.` }
}
const size = (region, m = NOW) => {
  const t = totalsAt(m, "abonelik", region), data = series("abonelik", region)
  return { visual: <><Num v={t.live} className="ty-big" /><Spark data={data.slice(0, m + 1)} ahead={data.slice(m + 1)} /></>, text: `${region ?? "Ağ"}, ${m === NOW ? "bugün" : monthYear(monthDate(m))}: ${num(t.dealers)} bayi${t.growth == null ? "" : `, üç ayda ${signedPct(t.growth)}`}.`, actions: [{ label: m === NOW ? "Levhada gör" : "O güne dön", run: ag({ m: m === NOW ? null : m, bolge: region }) }] }
}
const renewing = () => {
  const k = kpis()
  return k.breath == null ? { text: "Henüz yıllık yenileme kararı yok." } : { visual: <Ring v={k.breath} size={104} width={10} label={`Yenileme ${pct(k.breath)}`}><Num v={k.breath} kind="pct" className="ty-mid" /></Ring>, text: `Yıllık aboneliğin ${pct(k.breath)} kadarı yenilendi; geçen dönem ${pct(k.breathWas)}.`, actions: [{ label: "Gelgiti aç", run: () => go("yenileme") }] }
}
const visits = () => {
  const list = touchList(5), all = dealers(), d = list[0] && all.find((x) => x.id === list[0].dealer)
  return d && { visual: <LampRow list={list.map((c) => ({ id: c.dealer, name: c.name, risk: c.risk, growth: all.find((x) => x.id === c.dealer)?.growth }))} pick={d.id} by={(x) => x.risk} format={money} />, text: `Önce ${d.name}: ${RISK_DAYS} günde ${num(list[0].n)} yenilemede ${money(list[0].risk)} riskte.`, light: show(d, `${d.name} ilk durak.`), actions: [{ label: "Ziyaret planla", run: () => toast(`${d.repName}, ${d.name} ziyaretinde`, { undo: planVisit(d.id, { kind: "Kurtarma" }) }) }] }
}
const selling = () => { const list = [...packages()].sort((a, b) => b.live - a.live), p = list[0]; return { visual: <Bars height={130} data={list.map((x) => ({ label: x.name, v: x.live, on: x === p }))} format={num} />, text: `${p.name} önde: aboneliklerin ${pct(p.share)} payı.`, actions: [{ label: "Paketi aç", run: () => go(`paketler/${p.id}`) }] } }
const one = (d) => ({ visual: <><Num v={d.live} className="ty-big" /><Spark data={pulse(d.id).map((x) => x.live)} /></>, text: `${d.name}, ${d.city}: ${d.growth == null ? "yeni bayi" : `üç ayda ${signedPct(d.growth, 0)}`}, ${d.score} puan.`, light: show(d, `${d.name} burada.`), actions: [{ label: "Bayiyi aç", run: () => openDealer(d.id) }] })
const city = (p) => ({ visual: p.empty ? <PitRow list={[p]} pick={p.plate} /> : <LampRow list={near(dealers().filter((d) => d.plate === p.plate).sort((a, b) => b.live - a.live))} />, text: p.empty ? `${p.name}: bayi yok, ${num(p.gap || p.reach)} işletme bekliyor.` : `${p.name}: ${num(p.dealers.length)} bayi, ${num(p.live)} abonelik.`, light: [{ page: "ag", at: `il-${p.plate}`, before: visit({ plate: p.plate }), text: `${p.name} burada.` }], actions: [{ label: "İli aç", run: ag({ il: p.plate }) }] })
/** "haziran", "2025 haziran": en yakın geçmiş ay (0-24) */
function monthIn(q) {
  const k = MONTHS.findIndex((x) => new RegExp(`\\b${x}`).test(q)), y = +(q.match(/\b20\d\d\b/)?.[0] ?? 0)
  if (k < 0) return /gecen yil/.test(q) ? NOW - 12 : null
  for (let m = NOW; m >= 0; m--) { const d = monthDate(m); if (d.getMonth() === k && (!y || d.getFullYear() === y)) return m }
  return null
}
function answer(q, plain) {
  const has = (...w) => w.some((x) => plain.includes(x)), own = !!view.get().dealer, region = own ? null : REGIONS.find((r) => new RegExp(`\\b${fold(r)}`).test(plain)) ?? null, m = monthIn(plain)
  const words = (s) => new RegExp(`\\b${fold(s)}`).test(plain), d = dealers().find((x) => words(x.name)) ?? null
  if (d && has("hakedis")) return payOf(d)
  if (d && has("kaybed", "kacacak", "kacan", "risk", "kacabilir", "yenileme")) return losingOf(d)
  if (!own && has("en iyi", "en guclu", "en parlak", "birinci")) return best(region)
  if (!own && has("sonuyor", "sonuk", "en kotu", "zayif", "kuculen", "dusen")) return worst(region)
  if (has("kaybed", "kacacak", "kacan", "risk", "kacabilir")) return losing()
  if (!own && has("nereye", "bos il", "bayi ac", "cukur", "bosluk")) return where()
  if (!own && has("kime git", "ziyaret", "once kim")) return visits()
  if (has("hakedis")) return pay()
  if (has("yenileme oran", "nefes", "ne kadar yenil")) return renewing()
  if (has("paket", "cok satan")) return selling()
  if (m != null || region || has("buyu", "abonelig", "abonelik", "kac bayi")) return size(region, m ?? NOW)
  if (d) return one(d)
  const p = own ? null : provinces().find((x) => words(x.name))
  return p ? city(p) : null
}
const items = () => {
  const own = !!view.get().dealer
  return [
    { id: "oynat", group: "Ağ", label: "24 ayı oynat", icon: PlayIcon, words: "zaman geri sar", run: ag({ oynat: 1 }) },
    { id: "goz", group: "Ağ", label: "Bayi gözüyle bak", icon: EyeIcon, run: pickDealer },
    ...(own ? [] : REGIONS.map((r) => ({ id: r, group: "Bölge", label: r, hint: `${num(sum(dealers(), (d) => (d.region === r ? 1 : 0)))} bayi`, icon: Location01Icon, deep: true, run: ag({ bolge: r }) }))),
    ...(own ? [] : provinces().map((p) => ({ id: `il-${p.plate}`, group: "İl", label: p.name, hint: p.empty ? "bayi yok" : `${num(p.dealers.length)} bayi`, icon: Location01Icon, deep: true, run: ag({ il: p.plate }) }))),
    ...dealers().map((d) => ({ id: d.id, group: "Bayi", label: d.name, hint: d.city, words: `${d.district} ${d.owner} ${d.tier}`, icon: Store01Icon, deep: true, run: () => openDealer(d.id) })),
    ...(own ? [] : candidates().map((c) => ({ id: c.id, group: "Aday", label: c.name, hint: c.city, words: c.spot, icon: UserAdd01Icon, deep: true, run: () => go(`adaylar/${c.id}`) }))),
  ]
}
const box = { answer, chips: HQ }
export function useAsk() { const list = useSel(items), own = view.use((v) => v.dealer); box.items = list; box.chips = own ? OWN : HQ; return box }
