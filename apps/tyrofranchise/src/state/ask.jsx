// Sor (⌘K): alan soruları seçicilerden cevaplanır; cevap önce çizim, sonra en çok 14 sözcük. Her cevap bir sayfaya gider.
import EyeIcon from "@hugeicons/core-free-icons/EyeIcon"
import Location01Icon from "@hugeicons/core-free-icons/Location01Icon"
import PackageIcon from "@hugeicons/core-free-icons/PackageIcon"
import PlayIcon from "@hugeicons/core-free-icons/PlayIcon"
import Store01Icon from "@hugeicons/core-free-icons/Store01Icon"
import UserAdd01Icon from "@hugeicons/core-free-icons/UserAdd01Icon"
import UserIcon from "@hugeicons/core-free-icons/UserIcon"
import { fold, go, money, monthYear, num, Num, pct, Ring, signedPct, Spark, sum, toast } from "@tyro/ui"
import { REGIONS } from "@tyro/world"
import { bestGap, candidates, customers, dealers, hollows, kpis, LAST, monthDate, monthKey, NOW, openDealer, packages, payout, PAYOUT_STATES, payoutSeries, payoutTotals, planVisit, provinces, pulse, renewals, RISK_DAYS, series, totalsAt, touchList, useSel, view } from "@/state/index.js"
import { pickDealer } from "@/state/dealerView.jsx"
import { Avatar, Shop, Silhouette, Tile } from "@/look/parts.jsx"
import { Bar as Fill } from "@/look/charts.jsx"

const HQ = ["Ege'de en iyi bayi", "Bu ay ne kaybediyorum", "Nereye bayi açalım", "En çok satan ürün"], OWN = ["Bu ay ne kaybediyorum", "Hakediş toplamı", "Yenileme oranı", "En iyi müşteri"]
const MONTHS = ["ocak", "subat", "mart", "nisan", "mayis", "haziran", "temmuz", "agustos", "eylul", "ekim", "kasim", "aralik"]
/** Cevabın çizimi: en çok beş satırlık sıralama, satıra basınca kendi sayfası açılır */
const Ranks = ({ rows }) => { const top = Math.max(1e-9, ...rows.map((r) => r.v)); return <ul className="fr-sira fr-cevap" style={{ "--k": "minmax(0,1.3fr) minmax(3rem,1fr) 4.5rem" }}>{rows.slice(0, 5).map((r) => <li key={r.id}><button type="button" onClick={r.open}><span className="fr-kim">{r.mark}<span><b>{r.name}</b><small>{r.sub}</small></span></span><Fill v={Math.max(0, r.v) / top} tone={r.tone} /><em>{r.text}</em></button></li>)}</ul> }
const shop = (d, v, text, tone) => ({ id: d.id, mark: <Shop m={d.mood} front={d.front} s={30} />, name: d.name, sub: d.city, v, text, tone, open: () => openDealer(d.id) })
const place = (p) => ({ id: p.plate, mark: <Silhouette plate={p.plate} s={28} />, name: p.name, sub: p.empty ? "bayi yok" : `${num(p.dealers.length)} bayi`, v: p.worth, text: money(p.worth), open: () => go("adaylar", { gorunum: "harita", il: p.plate }) })

const best = (region) => {
  const all = dealers().filter((x) => (!region || x.region === region) && !x.fresh && x.breath != null).sort((a, b) => b.score - a.score), d = all[0]
  return d && { visual: <Ranks rows={all.slice(0, 5).map((x) => shop(x, x.score, `${x.score} puan`))} />, text: `${d.name}, ${d.city}: ${d.score} puan, ${num(d.live)} canlı abonelik.`, actions: [{ label: "Bayiyi aç", run: () => openDealer(d.id) }, { label: "Sıralamayı aç", run: () => go("enler", region ? { bolge: region } : undefined) }] }
}
const worst = (region) => {
  const all = dealers().filter((x) => (!region || x.region === region) && x.growth != null).sort((a, b) => a.growth - b.growth), d = all[0], low = all.slice(0, 5)
  return d && { visual: <Ranks rows={low.map((x) => shop(x, Math.max(0, -x.growth), signedPct(x.growth, 0), "var(--fv-neg)"))} />, text: d.growth < 0 ? `${d.name} üç ayda ${pct(-d.growth)} küçüldü.` : `Küçülen bayi yok; en yavaşı ${d.name}.`, actions: [{ label: "Bayiyi aç", run: () => openDealer(d.id) }] }
}
const losing = () => {
  const k = kpis(), list = touchList(5), all = dealers()
  return { visual: <><Num v={k.risk30} kind="money" className="ty-big" /><Ranks rows={list.map((c) => { const d = all.find((x) => x.id === c.dealer); return d && { ...shop(d, c.risk, money(c.risk), "var(--fv-neg)"), sub: `${num(c.n)} yenileme` } }).filter(Boolean)} /></>, text: `30 günde kaçabilir; son 30 günde ${num(k.lost30)} abonelik gitti.`, actions: [{ label: "Yenilemeleri aç", run: () => go("yenileme", { gorunum: "liste" }) }] }
}
const where = () => {
  const g = bestGap(), list = hollows().slice(0, 5)
  if (!list.length) return null
  const p = g?.province ?? list[0], rows = list.some((x) => x.plate === p.plate) ? list : [p, ...list.slice(0, 4)]
  return { visual: <Ranks rows={rows.map(place)} />, text: g ? `${p.name}: ${money(p.worth)} yıllık boşluk, ${g.candidate.name} uygun.` : `${p.name}: ${money(p.worth)} yıllık boşluk, uygun aday yok.`, actions: [g ? { label: "Adayı aç", run: () => go(`adaylar/${g.candidate.id}`) } : { label: "Adaylar", run: () => go("adaylar") }, { label: "Haritada aç", run: () => go("adaylar", { gorunum: "harita", il: p.plate }) }] }
}
const pay = () => {
  const t = payoutTotals(LAST), past = payoutSeries().slice(0, -1).map((x) => x.net)
  return { visual: <><Num v={t.net} kind="money" className="ty-big" /><Spark data={past} /></>, text: view.get().dealer ? `${monthYear(monthDate(LAST))} hakedişi.` : `${monthYear(monthDate(LAST))}: ${num(t.n)} bayi, ${num(t.waiting)} hakediş bekliyor.`, actions: [{ label: "Hakedişi aç", run: () => go("hakedis") }] }
}
/** Bayi adı geçen para ve yenileme soruları o bayiyle cevaplanır */
const payOf = (d) => {
  const p = payout(`${d.id}:${monthKey(LAST)}`)
  return p ? { visual: <><Num v={p.net} kind="money" className="ty-big" /><Spark data={payoutSeries(d.id).slice(0, -1).map((x) => x.net)} /></>, text: `${d.name}, ${monthYear(monthDate(LAST))}: ${PAYOUT_STATES[p.status].label.toLocaleLowerCase("tr")}.`, actions: [{ label: "Hakedişi aç", run: () => go(`hakedis/${p.month}/${d.id}`) }] } : { text: `${d.name} için kapanmış hakediş yok.` }
}
const losingOf = (d) => {
  const list = renewals({ to: RISK_DAYS, dealer: d.id }), risk = sum(list, (r) => r.amount * r.risk)
  return list.length ? { visual: <Num v={risk} kind="money" className="ty-big" />, text: `${d.name}: ${RISK_DAYS} günde ${num(list.length)} yenilemeden kaçabilecek tutar.`, actions: [{ label: "Yenilemeleri aç", run: () => go("yenileme", { gorunum: "liste", bayi: d.id }) }] } : { text: `${d.name} için ${RISK_DAYS} günde bekleyen yenileme yok.` }
}
const size = (region, m = NOW) => {
  const t = totalsAt(m, "abonelik", region), data = series("abonelik", region)
  return { visual: <><Num v={t.live} className="ty-big" /><Spark data={data.slice(0, m + 1)} ahead={data.slice(m + 1)} /></>, text: `${region ?? "Ağ"}, ${m === NOW ? "bugün" : monthYear(monthDate(m))}: ${num(t.dealers)} bayi${t.growth == null ? "" : `, üç ayda ${signedPct(t.growth)}`}.`, actions: [{ label: m === NOW ? "Haritada aç" : "O güne dön", run: m === NOW ? () => go("ag", { gorunum: "harita", bolge: region }) : ag({ m, bolge: region }) }] }
}
const renewing = () => {
  const k = kpis()
  return k.breath == null ? { text: "Henüz yıllık yenileme kararı yok." } : { visual: <Ring v={k.breath} size={104} width={10} label={`Yenileme ${pct(k.breath)}`}><Num v={k.breath} kind="pct" className="ty-mid" /></Ring>, text: `Yıllık aboneliğin ${pct(k.breath)} kadarı yenilendi; geçen dönem ${pct(k.breathWas)}.`, actions: [{ label: "Yenilemeleri aç", run: () => go("yenileme") }] }
}
const visits = () => {
  const list = touchList(5), all = dealers(), d = list[0] && all.find((x) => x.id === list[0].dealer)
  return d && { visual: <Ranks rows={list.map((c) => { const x = all.find((y) => y.id === c.dealer); return x && shop(x, c.risk, money(c.risk), "var(--fv-neg)") }).filter(Boolean)} />, text: `Önce ${d.name}: ${RISK_DAYS} günde ${num(list[0].n)} yenilemede ${money(list[0].risk)} riskte.`, actions: [{ label: "Ziyaret planla", run: () => toast(`${d.repName}, ${d.name} ziyaretinde`, { undo: planVisit(d.id, { kind: "Kurtarma" }) }) }] }
}
const selling = () => { const list = [...packages()].sort((a, b) => b.live - a.live), p = list[0]; return p && { visual: <Ranks rows={list.map((x) => ({ id: x.id, mark: <Tile i={x.i} s={28} />, name: x.name, sub: `payı ${pct(x.share)}`, v: x.live, text: num(x.live), tone: x.tone, open: () => go(`urunler/${x.id}`) }))} />, text: `${p.name} önde: aboneliklerin ${pct(p.share)} payı.`, actions: [{ label: "Ürünü aç", run: () => go(`urunler/${p.id}`) }] } }
const buyers = () => { const list = [...customers()].sort((a, b) => b.paid12 - a.paid12).slice(0, 5), c = list[0]; return c && { visual: <Ranks rows={list.map((x) => ({ id: x.id, mark: <Avatar name={x.name} s={28} big={x.big} />, name: x.name, sub: x.dealerName, v: x.paid12, text: money(x.paid12), open: () => go(`musteriler/${x.id}`) }))} />, text: `${c.name}: son bir yılda ${money(c.paid12)} ile ilk sırada.`, actions: [{ label: "Müşteriyi aç", run: () => go(`musteriler/${c.id}`) }, { label: "Sıralamayı aç", run: () => go("enler") }] } }
const one = (d) => ({ visual: <><Num v={d.live} className="ty-big" /><Spark data={pulse(d.id).map((x) => x.live)} /></>, text: `${d.name}, ${d.city}: ${d.growth == null ? "yeni bayi" : `üç ayda ${signedPct(d.growth, 0)}`}, ${d.score} puan.`, actions: [{ label: "Bayiyi aç", run: () => openDealer(d.id) }] })
const city = (p) => ({ visual: p.empty ? <Ranks rows={[place(p)]} /> : <Ranks rows={dealers().filter((d) => d.plate === p.plate).sort((a, b) => b.live - a.live).slice(0, 5).map((d) => shop(d, d.live, num(d.live)))} />, text: p.empty ? `${p.name}: bayi yok, ${num(p.gap || p.reach)} işletme bekliyor.` : `${p.name}: ${num(p.dealers.length)} bayi, ${num(p.live)} abonelik.`, actions: [{ label: "İli aç", run: () => go("ag", { gorunum: "harita", il: p.plate }) }] })
const ag = (q) => () => go("ag", { gorunum: "kabartma", ...q })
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
  if (has("en iyi musteri", "buyuk musteri")) return buyers()
  if (!own && has("en iyi", "en guclu", "en parlak", "birinci")) return best(region)
  if (!own && has("sonuyor", "sonuk", "en kotu", "zayif", "kuculen", "dusen")) return worst(region)
  if (has("kaybed", "kacacak", "kacan", "risk", "kacabilir")) return losing()
  if (!own && has("nereye", "bos il", "bayi ac", "cukur", "bosluk")) return where()
  if (!own && has("kime git", "ziyaret", "once kim")) return visits()
  if (has("hakedis")) return pay()
  if (has("yenileme oran", "nefes", "ne kadar yenil")) return renewing()
  if (has("urun", "paket", "cok satan")) return selling()
  if (has("musteri")) return buyers()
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
    ...(own ? [] : REGIONS.map((r) => ({ id: r, group: "Bölge", label: r, hint: `${num(sum(dealers(), (d) => (d.region === r ? 1 : 0)))} bayi`, icon: Location01Icon, deep: true, run: () => go("ag", { gorunum: "harita", bolge: r }) }))),
    ...(own ? [] : provinces().map((p) => ({ id: `il-${p.plate}`, group: "İl", label: p.name, hint: p.empty ? "bayi yok" : `${num(p.dealers.length)} bayi`, icon: Location01Icon, deep: true, run: () => go("ag", { gorunum: "harita", il: p.plate }) }))),
    ...dealers().map((d) => ({ id: d.id, group: "Bayi", label: d.name, hint: d.city, words: `${d.district} ${d.owner} ${d.tier}`, icon: Store01Icon, deep: true, run: () => openDealer(d.id) })),
    ...packages().map((p) => ({ id: `u-${p.id}`, group: "Ürün", label: p.name, hint: `${num(p.live)} abonelik`, icon: PackageIcon, deep: true, run: () => go(`urunler/${p.id}`) })),
    ...customers().map((c) => ({ id: c.id, group: "Müşteri", label: c.name, hint: c.dealerName, icon: UserIcon, deep: true, run: () => go(`musteriler/${c.id}`) })),
    ...(own ? [] : candidates().map((c) => ({ id: c.id, group: "Aday", label: c.name, hint: c.city, words: c.spot, icon: UserAdd01Icon, deep: true, run: () => go(`adaylar/${c.id}`) }))),
  ]
}
const box = { answer, chips: HQ }
export function useAsk() { const list = useSel(items), own = view.use((v) => v.dealer); box.items = list; box.chips = own ? OWN : HQ; return box }
