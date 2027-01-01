// Genel bakış: işin bütünü tek bakışta. Pano rakamları, Bugün işleri, Değişim nedenleri gösterir.
import { useMemo, useState } from "react"
import { dayLong, go, money, num, pct, Segmented, sum, useRoute, weekday } from "@tyro/ui"
import { activities, board, brief, dateOf, daily, dealers, flow, KINDS, LAST, monthDate, monthKey, NOW, renewals, reps, setQuery, TODAY, useSel, view, visitPlan } from "@/state/index.js"
import { useHint } from "@/state/insights.jsx"
import { Bar, Card, Dealer, Export, Feed, hitsOf, Key, Mark, More, openRow, Page, Pills, Prod, REGION_PICK, Rows, Section, signed, Up, useLook, useSift } from "@/look/parts.jsx"
import { Jobs, jobsNow, KINDS_OF } from "@/look/jobs.jsx"
import { Bar as Fill, Bridge, Columns } from "@/look/charts.jsx"
import { Inset } from "@/network/Inset.jsx"
import { person } from "@tyro/world/people.js"
import { DEALERS } from "@/data/world.js"
import { Kpi } from "@tyro/ui/work.jsx"
import "./Overview.css"

const LOOKS = [{ id: "pano", label: "Pano" }, { id: "bugun", label: "Bugün" }, { id: "degisim", label: "Değişim" }]
const REPS = [...new Set(DEALERS.map((d) => d.rep))].map((id) => ({ id, label: person(id).name }))
/** Son kapanan ay; ay yeterince ilerlediyse içinde bulunulan ay */
export const TIP = TODAY.getDate() >= 10 ? NOW : LAST
export const TWELVE = Array.from({ length: 12 }, (_, i) => TIP - 11 + i)
export const MONEY_KEY = <Key items={[["Yenileme", "kutu", "var(--fr-renew)"], ["İlk satış", "kutu", "var(--fr-first)"], ["Geçen yıl", "centik", "var(--fv-past)"]]} />
export const monthCard = (f = money) => (x) => <><h4>{monthDate(x.m).toLocaleDateString("tr", { month: "long", year: "numeric" })}</h4><Rows items={[["Yenileme", f(x.parts[0])], ["İlk satış", f(x.parts[1])], ["Toplam", f(x.parts[0] + x.parts[1])], ...(x.was != null ? [["Geçen yıl", f(x.was)]] : [])]} />{x.was > 0 && <p className="fw-alt"><Up v={(x.parts[0] + x.parts[1]) / x.was - 1} /></p>}</>
export const yearOf = (fl) => TWELVE.map((m) => ({ m, parts: [fl[m].renew, fl[m].first], was: m >= 12 ? fl[m - 12].renew + fl[m - 12].first : null, live: fl[m].live }))

const SPAN = [{ id: "30", label: "30 gün" }, { id: "90", label: "90 gün" }, { id: "365", label: "12 ay" }]

export function Overview() {
  const sift = useSift(), [look, setLook] = useLook("genel", LOOKS), own = view.use((v) => v.dealer), only = useMemo(() => ({ ...(sift.bolge && { region: sift.bolge }), ...(sift.satisci && { rep: sift.satisci }) }), [sift.bolge, sift.satisci]), View = { pano: Board, bugun: Today, degisim: Shift }[look]
  const rows = useSel(board, "bayi", 30, only), [hint, lit] = useHint("obek", "nabiz", "kesinti", "bosluk", "sozlesme")
  return (
    <Page flow name="Genel bakış" sub={`${dayLong(TODAY)}, ${weekday(TODAY)}`} className="fr-genel" looks={LOOKS} look={look} onLook={setLook} hint={look === "pano" && hint}
      acts={<Export file="Genel bakış" rows={rows} columns={[{ title: "Bayi", key: "name", width: 26 }, { title: "Tahsilat, 30 gün", key: "rev", format: "#,##0" }, { title: "Abonelik", key: "live" }, { title: "Yeni", key: "fresh" }, { title: "Kaçan", key: "lost" }, { title: "Yenileme", key: "breath", format: "0.0%" }]} />}
      bar={<Bar sift={sift} find="Bayi, müşteri, ürün ara" hits={hitsOf()} picks={own ? [] : [REGION_PICK, { key: "satisci", label: "Satışçı", all: "Bütün satışçılar", options: REPS }]} end={look === "degisim" && <Segmented label="Dönem" options={SPAN} value={sift.sure ?? "90"} onChange={(v) => setQuery({ sure: v })} />} />}>
      <View {...{ sift, only, own, lit }} />
    </Page>
  )
}

/** Süzgeçte kalan bayiler */
const useMine = ({ bolge, satisci }) => { const list = useSel(dealers); return useMemo(() => list.filter((d) => (!bolge || d.region === bolge) && (!satisci || d.rep === satisci)), [list, bolge, satisci]) }

// ── Pano ──
function Board({ sift, only, own, lit }) {
  const k = useSel(brief, only), fl = useSel(flow, only), jobs = useSel(jobsNow).filter((j) => j.id !== lit), tip = fl[TIP], was = fl[TIP - 12], tail = (f) => TWELVE.map((m) => f(fl[m])), mine = useMine(sift)
  return (
    <>
      <div className="fw-kpis" data-light="rakam">
        <Kpi name="Tahsilat, 30 gün" v={money(k.rev)} up={<Up v={k.revWas ? k.rev / k.revWas - 1 : null} />} note="önceki 30 gün" data={tail((x) => x.rev)} tone="var(--fv-cast)" onClick={() => go("tahsilat")} />
        <Kpi name="Abonelik" v={num(k.live)} up={<Up v={k.was ? k.live / k.was - 1 : null} />} note="üç ayda" data={tail((x) => x.live)} tone="var(--fv-cast)" onClick={() => go("musteriler")} />
        <Kpi name="Yeni satış, 30 gün" v={num(k.fresh)} up={<Up v={k.freshWas ? k.fresh / k.freshWas - 1 : null} />} note={`${num(k.lost)} kaçan`} onClick={() => go("enler", { olcu: "yeni" })} />
        <Kpi name="Yenileme oranı" v={k.breath == null ? "–" : pct(k.breath)} up={<Up v={k.breath != null && k.breathWas != null ? k.breath - k.breathWas : null} />} note="üç ayda" onClick={() => go("yenileme")} />
      </div>
      <Section name="Para ve ağ">
        <div className="fv-altin fr-buyuk">
          <Card name="Bayi ağı" light="harita" side={<More onClick={() => go("ag")}>Haritayı aç</More>}><Inset list={mine} region={sift.bolge} /></Card>
          <Card light="tahsilat" name={<span className="fw-tac"><b>{money(tip.rev)}</b><Up v={was.rev ? tip.rev / was.rev - 1 : null} /><em data-tip="Geçen yılın aynı ayına göre">{monthDate(TIP).toLocaleDateString("tr", { month: "long" })} tahsilatı</em></span>}>
            <Columns months={yearOf(fl)} tones={["var(--fr-renew)", "var(--fr-first)"]} card={monthCard()} label="Aylık tahsilat" onPick={(m) => go("tahsilat", { gorunum: "aylar", ay: monthKey(m) })} />
            <div className="fr-alt">{MONEY_KEY}</div>
          </Card>
        </div>
      </Section>
      <Section name="Bugün" side={<More onClick={() => go("genel", { gorunum: "bugun" })}>{num(jobs.length)} işin hepsi</More>}>
        <div className="fv-altin"><Card light="isler"><Jobs list={jobs} n={5} /></Card><Week sift={sift} /></div>
      </Section>
      <Section name="En iyiler" note="Son 90 gün, tahsilata göre">
        <div className="fv-izg"><Best only={only} own={own} /><Card name="Ürünler" light="urunler" side={<More onClick={() => go("urunler")}>Hepsi</More>}><div className="fw-govde"><ProductRows only={only} /></div></Card></div>
      </Section>
    </>
  )
}
const MOOD_TONE = { parlak: "var(--fv-cast)", dengeli: "var(--fv-cast)", sonuyor: "var(--ty-ink)", tomurcuk: "var(--fr-new)" }
export const pinOf = (d) => ({ id: d.id, lon: d.lon, lat: d.lat, plate: d.plate, label: d.name, tone: MOOD_TONE[d.mood], tip: `${d.name}: ${num(d.live)} abonelik` })
const TABS = [{ id: "bayi", label: "Bayi" }, { id: "musteri", label: "Müşteri" }, { id: "il", label: "İl" }, { id: "satisci", label: "Satışçı" }]
function Best({ only, own }) {
  const [by, setBy] = useState(own ? "musteri" : "bayi"), people = useSel(reps, 90).filter((r) => !only.rep || r.id === only.rep), list = useSel(board, by, 90, only).slice(0, 6), top = list[0]?.rev || 1, goal = by === "satisci" && new Map(people.map((r) => [r.id, r.fresh90 / r.target]))
  return <Card light="enler" name={own ? "Müşteriler" : <Segmented size="sm" label="Konu" options={TABS} value={by} onChange={setBy} />} side={<More onClick={() => go("enler", { konu: by })}>Hepsi</More>}>
    <div className="fw-govde"><ul className="fw-sira" style={{ "--k": "1.25rem auto minmax(0,1fr) 4.75rem" }}>{list.map((r, i) => { const h = goal && goal.get(r.id); return <li key={r.id}><button type="button" onClick={() => openRow(by, r)} data-tip={h ? `Satış hedefinin ${pct(h)} kadarı` : undefined}><span className="fw-no">{i + 1}</span><Mark by={by} r={r} s={34} /><span className="fw-adc"><b>{r.name}</b><Fill v={h || r.rev / top} tone={h >= 1 ? "var(--fv-pos)" : undefined} /></span><em>{money(r.rev)}<small>{h ? `hedef ${pct(h)}` : <Up v={r.revGrowth} d={0} />}</small></em></button></li> })}</ul></div>
  </Card>
}
export function ProductRows({ only, span = 90 }) {
  const list = useSel(board, "urun", span, only), top = list[0]?.rev || 1
  return <ul className="fw-sira" style={{ "--k": "minmax(0,1fr) auto" }}>{list.map((r) => <li key={r.id}><button type="button" onClick={() => go(`urunler/${r.id}`)}><span className="fr-urs"><Prod i={r.k} s={30} sub={`${num(r.live)} abonelik`} /><Fill v={r.rev / top} tone={`var(--fr-p${r.k + 1})`} /></span><em>{money(r.rev)}<small><Up v={r.revGrowth} d={0} /></small></em></button></li>)}</ul>
}

// ── Bugün ──
/** Önümüzdeki yedi gün: vadesi gelen tutar ve ziyaretler; güne basınca o günün yenilemeleri */
function Week({ sift }) {
  const queue = useSel(renewals), plan = useSel(visitPlan), cash = useSel(daily).get(0), names = new Set(useMine(sift).map((d) => d.id))
  const week = Array.from({ length: 7 }, (_, d) => ({ d, date: dateOf(d), due: queue.filter((r) => r.due === d && names.has(r.dealer)), visits: plan.filter((v) => v.day === d && names.has(v.dealer)) })), peak = Math.max(1, ...week.map((x) => sum(x.due, (r) => r.amount)))
  return (
    <Card name="Önümüzdeki yedi gün" light="hafta">
      <div className="fr-hafta">{week.map((x) => { const v = sum(x.due, (r) => r.amount); return <button key={x.d} type="button" data-bugun={!x.d || undefined} onClick={() => go("yenileme", { gorunum: "takvim", gun: x.d })} data-tip={`${num(x.due.length)} yenileme, ${money(v)}${x.visits.length ? `; ${x.visits.map((z) => z.name).join(", ")} ziyareti` : ""}`}><i><u style={{ height: `${(v / peak) * 100}%` }} /></i><em>{x.visits.slice(0, 3).map((z) => <i key={z.id} />)}</em><b>{x.date.getDate()}</b><small>{x.d ? x.date.toLocaleDateString("tr", { weekday: "short" }) : "Bugün"}</small></button> })}</div>
      <div className="fr-alt"><Key items={[["Vadesi gelen tutar", "kutu", "var(--fv-bar)"], ["Ziyaret", "nokta", "var(--fr-new)"]]} /></div>
      <button type="button" className="fr-kasa" onClick={() => go("tahsilat", { gorunum: "gunler", gun: 0 })}><span>Bugün kasaya giren</span><b>{money(cash?.v ?? 0)}</b><small>{num(cash?.n ?? 0)} ödeme</small></button>
    </Card>
  )
}
function Today({ sift }) {
  const jobs = useSel(jobsNow), all = useSel(activities), [kind, setKind] = useState(null), [act, setAct] = useState("hepsi"), [more, setMore] = useState(false), [n, setN] = useState(6), names = new Set(useMine(sift).map((d) => d.id)), feed = all.filter((a) => names.has(a.dealer) && (act === "hepsi" || a.kind === act)), shown = jobs.filter((j) => !kind || j.kind === kind), few = more ? shown : shown.slice(0, 5)
  return (
    <>
      <div className="fv-altin">
        <Card name={`${num(shown.length)} iş`} light="isler" side={<Pills label="İş türü" value={kind} onPick={setKind} items={KINDS_OF.map((x) => ({ ...x, n: jobs.filter((j) => j.kind === x.id).length })).filter((x) => x.n)} />}><Jobs list={few} big />{few.length < shown.length && <footer className="fv-foot"><span /><More onClick={() => setMore(true)}>{num(shown.length - few.length)} iş daha</More></footer>}</Card>
        <Week sift={sift} />
      </div>
      <Section name="Sahadan haberler" light="akis" side={<Segmented size="sm" label="Tür" value={act} onChange={setAct} options={[{ id: "hepsi", label: "Tümü" }, ...["ziyaret", "telefon", "toplanti"].map((id) => ({ id, label: KINDS[id].label }))]} />}>
        <Card><div className="fw-govde fr-ikikol"><Feed items={feed.slice(0, n)} /></div>{feed.length > n && <footer className="fv-foot"><span>{num(feed.length)} haber</span><More onClick={() => setN(n + 20)}>Daha eskiler</More></footer>}</Card>
      </Section>
    </>
  )
}

// ── Değişim ──
const BYS = [{ id: "bolge", label: "Bölge" }, { id: "urun", label: "Ürün" }, { id: "satisci", label: "Satışçı" }], WHAT = [{ id: "abonelik", label: "Abonelik" }, { id: "tahsilat", label: "Tahsilat" }]
function Shift({ only }) {
  const { query } = useRoute("genel"), by = query.kirilim ?? "bolge", what = query.neyin ?? "abonelik", span = +(query.sure ?? 90), money_ = what === "tahsilat", f = money_ ? money : num, a = (r) => (money_ ? r.revWas : r.was), b = (r) => (money_ ? r.rev : r.live)
  const rows = useSel(board, by === "bolge" ? "bayi" : by, span, only), ds = useSel(board, "bayi", span, only), all = useSel(dealers), region = new Map(all.map((d) => [d.id, d.region]))
  const groups = by === "bolge" ? [...rows.reduce((m, r) => { const k = region.get(r.id), x = m.get(k) ?? m.set(k, { id: k, name: k, a: 0, b: 0, fresh: 0, lost: 0 }).get(k); x.a += a(r); x.b += b(r); x.fresh += r.fresh; x.lost += r.lost; return m }, new Map()).values()] : rows.map((r) => ({ id: r.id, name: r.name.split(" ")[0], full: r.name, a: a(r), b: b(r), fresh: r.fresh, lost: r.lost }))
  const from = sum(groups, (g) => g.a), to = sum(groups, (g) => g.b), fresh = sum(groups, (g) => g.fresh), lost = sum(groups, (g) => g.lost), list = ds.map((r) => ({ ...r, diff: b(r) - a(r) })).filter((r) => a(r) > 0).sort((x, y) => y.diff - x.diff), less = list.filter((r) => r.diff < 0).reverse(), n = Math.min(5, Math.max(3, less.length)), ups = list.filter((r) => r.diff > 0).slice(0, n), downs = less.slice(0, n), peak = Math.max(1, ...[...ups, ...downs].map((r) => Math.abs(r.diff)))
  const steps = [{ label: money_ ? "Önceki dönem" : `${span} gün önce`, v: from, kind: "tam", tone: "var(--fv-rest)" }, ...groups.map((g) => ({ label: g.name, v: g.b - g.a, kind: g.b >= g.a ? "art" : "az", note: g.a ? signed(pct)((g.b - g.a) / g.a) : "yeni", tip: `${g.full ?? g.name}: ${f(g.a)} → ${f(g.b)}`, g })).sort((x, y) => y.v - x.v), { label: money_ ? "Bu dönem" : "Bugün", v: to, kind: "tam", tone: "var(--fv-cast)" }]
  const Side = ({ rows: xs, up }) => <ul className="fw-sira" style={{ "--k": "minmax(0,1.1fr) minmax(3rem,1fr) 4.25rem" }}>{xs.map((r) => <li key={r.id}><button type="button" onClick={() => go(`bayiler/${r.id}`)}><Dealer d={all.find((d) => d.id === r.id)} link={false} /><Fill v={Math.abs(r.diff) / peak} tone={up ? "var(--fv-pos)" : "var(--fv-neg)"} /><em>{signed(f)(r.diff)}<small>{signed(pct)(r.diff / a(r))}</small></em></button></li>)}{!xs.length && <li className="fw-bos">{up ? "Büyüyen bayi yok" : "Küçülen bayi yok"}</li>}</ul>
  return (
    <>
      <Card className="fr-kopru" light="kopru" name={<span className="fw-tac"><b>{signed(f)(to - from)}</b><Up v={from ? to / from - 1 : null} /><em>{money_ ? "tahsilat farkı" : `${num(fresh)} yeni, ${num(lost)} kaçan`}</em></span>} side={<><Segmented size="sm" label="Ölçü" options={WHAT} value={what} onChange={(v) => setQuery({ neyin: v })} /><Segmented size="sm" label="Kırılım" options={BYS} value={by} onChange={(v) => setQuery({ kirilim: v })} /></>}>
        <Bridge steps={steps} f={f} from={0.93} label="Değişimin kaynağı" onPick={(x) => x.g && (by === "bolge" ? setQuery({ bolge: x.g.id }) : openRow(by, x.g))} />
      </Card>
      <Section name="Bayiler" side={<More onClick={() => go("bayiler", { durum: "sonuyor" })}>İlgi isteyenler</More>}>
        <div className="fv-izg">
          <Card name="En çok büyüyen" light="buyuyen"><div className="fw-govde"><Side rows={ups} up /></div></Card>
          <Card name="En çok küçülen" light="kuculen"><div className="fw-govde"><Side rows={downs} /></div></Card>
        </div>
      </Section>
    </>
  )
}
