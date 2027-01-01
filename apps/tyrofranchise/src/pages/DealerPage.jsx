// Bayinin sayfası: özetten geçmişe altı sekme. Bayi gözünde aynı sayfa "Dükkânım" olur, merkezin düğmeleri gizlenir.
import { useEffect, useMemo, useState } from "react"
import CallIcon from "@hugeicons/core-free-icons/CallIcon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import EyeIcon from "@hugeicons/core-free-icons/EyeIcon"
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon"
import Coins01Icon from "@hugeicons/core-free-icons/Coins01Icon"
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon"
import { Button, day, dayLong, Find, go, Menu, money, monthYear, num, pct, Segmented, Slider, toast } from "@tyro/ui"
import { activities, board, cancelVisit, customers, dateOf, dealer, flow, KINDS, lookAs, MODULES, monthDate, monthKey, packageMatrix, PACKAGES, PAYOUT_STATES, payouts, payoutSeries, peopleOf, promote, pulse, remind, renewals, renewContract, setQuery, setTarget, storyOf, tierNext, useSel, view } from "@/state/index.js"
import { Card, Cust, Export, Feed, Key, Mood, More, Person, Prod, Stars, State, Table, Up } from "@/look/parts.jsx"
import { Bar as Fill, Columns } from "@/look/charts.jsx"
import { Storefront } from "@/look/marks.jsx"
import { Detail, useTab } from "@/look/Detail.jsx"
import { VisitButton } from "@/look/Visit.jsx"
import { CUST_EXPORT, customerColumns, dueText } from "@/look/tables.jsx"
import { monthCard, MONEY_KEY, yearOf } from "./Overview.jsx"
import "./Dealers.css"

const copy = (text, what) => navigator.clipboard?.writeText(text).then(() => toast(`${what} kopyalandı`), () => toast(text))
const partText = (p) => (p.value == null ? "ölçülemedi" : p.kind === "pct" ? pct(p.value) : `${num(p.value)} gün önce`)

export function DealerPage({ id, query }) {
  const d = useSel(dealer, id), own = view.use((v) => v.dealer) != null, only = useMemo(() => ({ dealer: id }), [id]), fl = useSel(flow, only), list = useSel(customers), all = useSel(board, "bayi", 30), nextTier = useSel(tierNext, id)
  const mine = useMemo(() => list.filter((c) => c.dealer === id), [list, id]), people = useMemo(() => (d ? peopleOf(d) : []), [d]), place = all.findIndex((r) => r.id === id) + 1, now = all[place - 1]
  const tabs = [{ id: "ozet", label: "Özet" }, { id: "musteriler", label: "Müşteriler", n: num(mine.filter((c) => c.live).length) }, { id: "urunler", label: "Ürünler" }, { id: "hakedis", label: "Hakediş" }, { id: "kisiler", label: "Kişiler ve aktivite", n: people.length }, { id: "gecmis", label: "Geçmiş" }], tab = useTab(tabs)
  useEffect(() => { const t = document.querySelector(".fw-sekme [aria-selected=true]"), s = t?.parentElement; s?.scrollTo({ left: t.offsetLeft - (s.clientWidth - t.offsetWidth) / 2 }) }, [query.sekme]) // telefonda seçili sekme ekranda kalır
  if (!d) return null
  const Tab = { ozet: Summary, musteriler: Customers, urunler: Products, hakedis: Payouts, kisiler: People, gecmis: Story }[tab], tail = (k) => fl.slice(-13).map((m) => m[k])
  const menu = [{ label: "Yenilemeleri", icon: RefreshIcon, run: () => go("yenileme", { gorunum: "liste", bayi: id }) }, { label: "Hakedişi", icon: Coins01Icon, run: () => setQuery({ sekme: "hakedis" }) }, { label: "Tahsilatları", icon: Coins01Icon, run: () => go("tahsilat", { gorunum: "liste", bayi: id }) }, ...(own ? [] : ["-", { label: "Bayi gözüyle bak", icon: EyeIcon, run: () => { lookAs(id); go("genel") } }])]
  return (
    <Detail home={own ? null : "bayiler"} tall={tab === "ozet"} tabs={tabs} tab={tab} mark={<span className="by-onyuz"><Storefront d={d} h={76} /></span>} name={d.name}
      tags={<><Mood m={d.mood} /><Stars tier={d.tier} /></>} sub={<>{d.district && ![d.name, d.city, "Merkez"].includes(d.district) ? `${d.district}, ` : ""}<button type="button" className="fr-bag" onClick={() => go("ag", { il: d.plate })}>{d.city}</button><i className="by-nokta" />{d.owner}<i className="by-nokta" />Satışçı {own ? d.repName : <button type="button" className="fr-bag" onClick={() => go("bayiler", { gorunum: "liste", satisci: d.rep })}>{d.repName}</button>}</>}
      acts={<><Button icon={CallIcon} tip={d.phone} aria-label="Telefonu kopyala" onClick={() => copy(d.phone, "Telefon")} /><Button icon={Mail01Icon} tip={d.mail} aria-label="E-postayı kopyala" onClick={() => copy(d.mail, "E-posta")} />{!own && <VisitButton key={id} d={d} />}<Menu items={menu} align="end" label="Bayi"><Button kind="ghost" icon={MoreHorizontalIcon} aria-label="Diğer işlemler" /></Menu></>}
      kpis={[{ name: "Tahsilat, 30 gün", v: money(now?.rev ?? 0), up: <Up v={now?.revGrowth} />, note: own || !place ? null : `ağda ${place}. sırada`, data: tail("rev"), onClick: () => go("tahsilat", { gorunum: "aylar", bayi: id }) }, { name: "Abonelik", v: num(d.live), up: <Up v={d.growth} />, note: "üç ayda", data: tail("live"), onClick: () => setQuery({ sekme: "urunler" }) }, { name: "Müşteri", v: num(d.biz), note: d.quiet ? `${num(d.quiet)} sessiz cihaz` : `${num(d.term)} cihazlı`, onClick: () => setQuery({ sekme: "musteriler" }) }, { name: "Yenileme oranı", v: d.breath == null ? "–" : pct(d.breath), up: d.breathDelta != null && <Up v={d.breathDelta} />, note: d.breath == null ? "ilk yılı" : "üç ayda", onClick: () => go("yenileme", { gorunum: "liste", bayi: id }) }, { name: "90 günlük hedef", v: `${num(d.fresh90)} / ${num(d.target)}`, note: d.fresh90 >= d.target ? "hedef tamam" : `${num(d.target - d.fresh90)} satış kaldı` }]}>
      <Tab {...{ d, own, fl, mine, people, nextTier, query, only }} />
    </Detail>
  )
}

function Summary({ d, own, fl, nextTier }) {
  const due = useSel(renewals, useMemo(() => ({ dealer: d.id, to: 30 }), [d.id])), todo = due.filter((r) => !r.reminded), [v, setV] = useState(null), goal = v ?? d.target, risk = due.reduce((s, r) => s + r.amount * r.risk, 0)
  return (
    <div className="fw-on2">
      <Card style={{ "--s": 7 }} light="b-aylar" name="Aylık tahsilat" side={MONEY_KEY}><Columns months={yearOf(fl)} tones={["var(--fr-renew)", "var(--fr-first)"]} card={monthCard()} label={`${d.name} aylık tahsilatı`} onPick={(m) => go("tahsilat", { gorunum: "liste", ay: monthKey(m), bayi: d.id })} /></Card>
      <Card style={{ "--s": 5 }} light="b-puan" name={<span className="fw-buyuk"><b>{d.live ? d.score : "–"}</b>puan nasıl oluşuyor?</span>}><ul className="fr-parca">{d.parts.map((p) => <li key={p.id} data-tip={`${p.label}: ${partText(p)}`}><span>{p.label}</span><Fill v={p.got / p.max} tone={p.got / p.max < 0.4 ? "var(--fv-neg)" : p.got / p.max > 0.75 ? "var(--fv-pos)" : undefined} /><em>{num(p.got)}<small> / {num(p.max)}</small></em></li>)}</ul></Card>
      <Card style={{ "--s": 7 }} light="b-vade" name="Vadesi gelenler" side={todo.length > 0 ? <Button size="sm" onClick={() => toast(`${todo.length} işletmeye hatırlatıldı`, { undo: remind(todo.map((r) => r.id)) })}>Hepsine hatırlat</Button> : due.length > 0 && <span className="ty-3 ty-s">hepsine hatırlatıldı</span>}>
        <div className="fw-govde">{due.length ? <ul className="fw-sira" style={{ "--k": "minmax(0,1fr) auto 5.25rem" }}>{due.slice(0, 5).map((r) => <li key={r.id}><button type="button" onClick={() => go(`yenileme`, { gorunum: "liste", bayi: d.id, sec: r.s })}><Cust c={{ name: r.biz, big: / Grubu$/.test(r.biz) }} sub={r.pkgName} s={30} /><State t={r.due < 0 ? "kotu" : r.due <= 14 ? "uyari" : ""}>{dueText(r.due)}</State><em>{money(r.amount)}</em></button></li>)}</ul> : <p className="fw-bos">30 gün içinde vade yok</p>}</div>
        {due.length > 0 && <footer className="fv-foot"><span>{num(due.length)} yenileme, {money(risk)} riskte</span><More onClick={() => go("yenileme", { gorunum: "liste", bayi: d.id })}>Hepsi</More></footer>}
      </Card>
      <Card style={{ "--s": 5 }} light="b-kademe" name={nextTier ? `${nextTier.next} kademesine kalan` : "En üst kademede"} side={!nextTier ? <Stars tier={d.tier} /> : nextTier.ready && !own && <Button size="sm" kind="ink" onClick={() => toast(`${d.name} artık ${nextTier.next}`, { undo: promote(d.id) })}>Yükselt</Button>}>
        {nextTier ? <ul className="fr-kosul">{nextTier.checks.map((c) => <li key={c.label}><span>{c.label}</span><b>{c.kind === "pct" ? pct(c.value) : num(c.value)}<small className="ty-3"> / {c.kind === "pct" ? pct(c.need) : num(c.need)}</small></b><Fill v={c.value / c.need} tone={c.ok ? "var(--fv-pos)" : undefined} /></li>)}</ul> : null}
        <div className="fr-hedefayar"><header><b>Hedef</b><span>90 günde {num(goal)} yeni abonelik</span></header>{!own && <Slider label="90 günlük hedef" min={1} max={Math.max(30, d.fresh90 * 2, d.target + 10)} value={goal} mark={d.fresh90} onChange={setV} onCommit={(n) => { setV(null); if (n !== d.target) toast(`Hedef ${n} abonelik`, { undo: setTarget(d.id, n) }) }} />}</div>
        <div className="fr-hedefayar"><header><b>Sözleşme</b><span>{dayLong(dateOf(d.contract))}</span>{!own && d.contract <= 180 ? <Button size="sm" onClick={() => toast("Üç yıl uzadı", { undo: renewContract(d.id) })}>Üç yıl uzat</Button> : <span>{num(d.contract)} gün</span>}</header></div>
      </Card>
    </div>
  )
}
function Customers({ mine }) {
  const [q, setQ] = useState(""), [live, setLive] = useState("aktif"), rows = useMemo(() => mine.filter((c) => (live === "aktif" ? c.live : !c.live)), [mine, live]), n = mine.filter((c) => c.live).length
  return <Card light="b-musteri" name={<Find value={q} onChange={setQ} placeholder="Müşteri ara" />} side={<><Segmented size="sm" label="Müşteriler" value={live} onChange={setLive} options={[{ id: "aktif", label: `Aktif ${num(n)}` }, { id: "kayip", label: `Kayıp ${num(mine.length - n)}` }]} /><Export file="Bayi müşterileri" rows={rows} columns={CUST_EXPORT} /></>}><Table min={54} tel={["name", "arr", "state"]} label="Müşteriler" find={q} rows={rows} columns={customerColumns({ dealer: false })} sortBy={["arr", -1]} onPick={(c) => go(`musteriler/${c.id}`)} /></Card>
}
function Products({ d, only }) {
  const rows = useSel(board, "urun", 90, only), all = useSel(board, "urun", 90), total = rows.reduce((s, r) => s + r.live, 0) || 1, net = all.reduce((s, r) => s + r.live, 0) || 1, by = new Map(rows.map((r) => [r.id, r])), gap = useSel(packageMatrix).find((r) => r.dealer === d.id)?.gap
  const list = PACKAGES.map((p) => ({ p, r: by.get(p.id), part: (by.get(p.id)?.live ?? 0) / total, usual: (all.find((x) => x.id === p.id)?.live ?? 0) / net })).sort((a, b) => b.part - a.part), top = Math.max(...list.flatMap((x) => [x.part, x.usual]))
  const sec = useSel(board, "sektor", 90, only).filter((x) => x.live).sort((a, b) => b.live - a.live).slice(0, 8), high = Math.max(1, ...sec.map((x) => x.live))
  return (
    <div className="fw-iki" style={{ "--yan": "23rem" }}>
      <Card name="Hangi ürün ne kadar satıyor?" side={<Key items={[["Bu bayi", "kutu", "var(--fv-bar)"], ["Ağ ortalaması", "centik", "var(--fv-past)"]]} />}><div className="fw-govde"><ul className="fw-sira by-urunler" style={{ "--k": "11rem minmax(0,1fr) 4rem 5.5rem" }}>{list.map(({ p, r, part, usual }) => <li key={p.id}><button type="button" onClick={() => go(`urunler/${p.id}`)}><Prod i={p.i} s={34} sub={`${num(r?.live ?? 0)} abonelik`} /><span className="by-oran"><Fill v={part / top} tone={p.tone} /><u style={{ left: `${(usual / top) * 100}%` }} data-tip={`Ağda payı ${pct(usual)}`} /></span><em>{pct(part)}<small>pay</small></em><em>{money(r?.rev ?? 0)}<small><Up v={r?.revGrowth} d={0} /></small></em></button></li>)}</ul></div></Card>
      <div className="fw-yig">{gap != null && <Card name="Satış fırsatı">{gap != null ? <div className="by-firsat"><Prod i={gap} s={52} /><p><b>{num(Math.max(0, d.biz - d.mix[gap]))}</b> müşterisi bu ürünü kullanmıyor.</p><Button kind="ink" onClick={() => go("musteriler", { bayi: d.id, eksik: PACKAGES[gap].id })}>Bu müşterileri aç</Button></div> : null}</Card>}
        <Card name="Kimlere satıyor?" style={gap == null ? { gridRow: "1 / -1" } : undefined}><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "6.5rem minmax(0,1fr) 3.5rem" }}>{sec.map((x) => <li key={x.id}><button type="button" onClick={() => go("musteriler", { bayi: d.id, sektor: x.id })}><span>{x.name}</span><Fill v={x.live / high} /><em>{num(x.live)}</em></button></li>)}</ul></div></Card></div>
    </div>
  )
}
const PTONE = { light: "yeni", good: "iyi", warn: "uyari", bad: "kotu", off: "" }
function Payouts({ d }) {
  const series = useSel(payoutSeries, d.id).slice(-13), rows = useMemo(() => series.map((x) => payouts(x.m).find((r) => r.dealer === d.id)).filter(Boolean).reverse(), [series, d.id])
  return (
    <div className="fw-yig" style={{ "--r": "minmax(14rem, 1fr) minmax(0, 1.2fr)" }}>
      <Card name="Aylık hakediş" side={<span className="ty-3 ty-s">son ay birikiyor</span>}><Columns months={series.map((x) => ({ m: x.m, parts: [x.net] }))} tones={["var(--fv-bar)"]} half label="Aylık hakediş" card={(x) => <><h4>{monthYear(monthDate(x.m))}</h4><b>{money(x.parts[0])}</b></>} onPick={(m) => { const r = rows.find((x) => x.m === m); if (r) go(`hakedis/${r.month}/${d.id}`) }} /></Card>
      <Card><Table dense label="Hakedişler" min={48} tel={["m", "net", "status"]} rows={rows} onPick={(r) => go(`hakedis/${r.month}/${d.id}`)} columns={[{ key: "m", title: "Ay", width: "18%", render: (r) => <b>{monthYear(monthDate(r.m))}</b> }, { key: "first", title: "İlk satış payı", right: true, render: (r) => money(r.first) }, { key: "renew", title: "Yenileme payı", right: true, render: (r) => money(r.renew) }, { key: "bonus", title: "Prim", right: true, render: (r) => (r.bonus ? money(r.bonus) : "–") }, { key: "cut", title: "Kesinti", right: true, render: (r) => (r.cut ? `−${money(r.cut)}` : "–") }, { key: "net", title: "Net", right: true, render: (r) => <b>{money(r.net)}</b>, total: (xs) => money(xs.reduce((s, r) => s + r.net, 0)) }, { key: "status", title: "Durum", width: "17%", render: (r) => <PState r={r} /> }]} /></Card>
    </div>
  )
}
export const PState = ({ r }) => <State t={PTONE[PAYOUT_STATES[r.status].tone]}>{PAYOUT_STATES[r.status].label}</State>
function People({ d, people, own }) {
  const [kind, setKind] = useState("hepsi"), [all, show] = useState(false), feed = useSel(activities, useMemo(() => ({ dealer: d.id }), [d.id])), shown = feed.filter((a) => kind === "hepsi" || a.kind === kind)
  return (
    <div className="fw-iki" style={{ "--yan": "minmax(0, 1.25fr)" }}>
      <Card name="Kişiler"><div className="fw-govde" style={{ padding: 0 }}><ul className="fr-kisiler">{people.map((p) => <li key={p.id}><Person name={p.name} sub={p.role} s={38} /><span className="fr-ilet"><Button size="sm" kind="ghost" icon={CallIcon} tip={p.phone} aria-label="Telefonu kopyala" onClick={() => copy(p.phone, "Telefon")} /><Button size="sm" kind="ghost" icon={Mail01Icon} tip={p.mail} aria-label="E-postayı kopyala" onClick={() => copy(p.mail, "E-posta")} /></span>{p.done && <span className="fr-pips" aria-label="Eğitimler">{p.done.map((ok, k) => <i key={k} data-ok={ok || undefined} data-tip={`${MODULES[k]} eğitimi${ok ? " tamam" : " eksik"}`} />)}</span>}</li>)}</ul></div></Card>
      <Card name="Aktiviteler" side={<Segmented size="sm" label="Tür" value={kind} onChange={setKind} options={[{ id: "hepsi", label: "Tümü" }, ...Object.keys(KINDS).filter((k) => feed.some((a) => a.kind === k)).map((id) => ({ id, label: KINDS[id].label }))]} />}>
        {d.plans.length > 0 && <ul className="by-planli">{d.plans.map((v) => <li key={v.id}><b>{v.kind} ziyareti</b><span>{day(dateOf(v.day))}</span>{!own && <Button size="sm" kind="ghost" onClick={() => toast("Ziyaret iptal edildi", { undo: cancelVisit(v.id) })}>İptal</Button>}</li>)}</ul>}
        <div className="fw-govde"><Feed items={all ? shown : shown.slice(0, 5)} dealer={false} />{!all && shown.length > 5 && <button type="button" className="fw-daha" onClick={() => show(true)}>{num(shown.length - 5)} aktivite daha</button>}</div>
      </Card>
    </div>
  )
}
function Story({ d }) {
  const p = useSel(pulse, d.id), list = useMemo(() => storyOf(d, p), [d, p])
  return <Card name={`${monthYear(dateOf(d.opened))} tarihinden beri`}><div className="fw-govde"><ul className="fw-hikaye">{list.map((x, i) => <li key={i}><small>{monthYear(x.date)}</small><i data-k={x.kind} /><b>{x.title}</b><small>{x.v ? money(x.v) : x.day > 0 ? `${num(x.day)} gün sonra` : ""}</small></li>)}</ul></div></Card>
}
