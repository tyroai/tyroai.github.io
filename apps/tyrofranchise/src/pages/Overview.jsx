// Genel bakış: işin bütünü tek bakışta. Pano rakamları, Bugün işleri, Değişim nedenleri gösterir.
import { useCallback, useMemo, useState } from "react"
import { Button, dayLong, go, money, num, pct, Segmented, sum, useRoute, weekday } from "@tyro/ui"
import { activities, board, brief, dateOf, daily, dealers, flow, KINDS, LAST, monthDate, NOW, payoutDesk, provinces, renewals, reps, setQuery, TODAY, useSel, view, visitPlan } from "@/state/index.js"
import { Bar, Big, Card, Dealer, Export, Feed, hitsOf, Key, Mark, More, openRow, Page, Person, Pills, Prod, REGION_PICK, Rows, signed, Up, useLook, useSift } from "@/look/parts.jsx"
import { Jobs, jobsNow, KINDS_OF } from "@/look/jobs.jsx"
import { Bar as Fill, Bridge, Columns, Trend } from "@/look/charts.jsx"
import { shade, Turkey } from "@/look/Turkey.jsx"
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

export function Overview() {
  const sift = useSift(), [look, setLook] = useLook("genel", LOOKS), own = view.use((v) => v.dealer), only = useMemo(() => ({ ...(sift.bolge && { region: sift.bolge }), ...(sift.satisci && { rep: sift.satisci }) }), [sift.bolge, sift.satisci]), View = { pano: Board, bugun: Today, degisim: Shift }[look]
  const rows = useSel(board, "bayi", 30, only)
  return (
    <Page name="Genel bakış" sub={`${dayLong(TODAY)}, ${weekday(TODAY)}`} className={`fr-genel is-${look}`} looks={LOOKS} look={look} onLook={setLook}
      acts={<Export file="Genel bakış" rows={rows} columns={[{ title: "Bayi", key: "name", width: 26 }, { title: "Tahsilat, 30 gün", key: "rev", format: "#,##0" }, { title: "Abonelik", key: "live" }, { title: "Yeni", key: "fresh" }, { title: "Kaçan", key: "lost" }, { title: "Yenileme", key: "breath", format: "0.0%" }]} />}
      bar={<Bar sift={sift} find="Bayi, müşteri, ürün, il ara" hits={hitsOf()} picks={own ? [] : [REGION_PICK, { key: "satisci", label: "Satışçı", all: "Bütün satışçılar", options: REPS }]} />}>
      <View {...{ sift, only, own }} />
    </Page>
  )
}

// ── Pano ──
function Board({ sift, only, own }) {
  const k = useSel(brief, only), fl = useSel(flow, only), desk = useSel(payoutDesk), jobs = useSel(jobsNow), feed = useSel(activities), months = yearOf(fl), tip = fl[TIP], was = fl[TIP - 12], tail = (f) => TWELVE.map((m) => f(fl[m])), wait = [...desk.ready, ...desk.decide]
  const list = useSel(dealers), ok = (d) => (!sift.bolge || d.region === sift.bolge) && (!sift.satisci || d.rep === sift.satisci), mineOnes = list.filter(ok), names = new Set(mineOnes.map((d) => d.id))
  return (
    <div className="fr-pano">
      <div className="fw-kpis" data-light="rakam">
        <Kpi name="Tahsilat, 30 gün" v={money(k.rev)} up={<Up v={k.revWas ? k.rev / k.revWas - 1 : null} />} note="önceki 30 gün" data={tail((x) => x.rev)} tone="var(--fv-cast)" onClick={() => go("tahsilat")} />
        <Kpi name="Abonelik" v={num(k.live)} up={<Up v={k.was ? k.live / k.was - 1 : null} />} note="üç ayda" data={tail((x) => x.live)} tone="var(--fv-cast)" onClick={() => go("ag")} />
        <Kpi name="Yeni satış, 30 gün" v={num(k.fresh)} up={<Up v={k.freshWas ? k.fresh / k.freshWas - 1 : null} />} note={`${num(k.lost)} kaçan`} onClick={() => go("enler", { olcu: "yeni" })} />
        <Kpi name="Yenileme oranı" v={k.breath == null ? "–" : pct(k.breath)} up={<Up v={k.breath != null && k.breathWas != null ? k.breath - k.breathWas : null} />} note="üç ay öncesine göre" onClick={() => go("yenileme")} />
        <Kpi name="Riskteki yenileme" v={money(k.risk)} note={`30 günde ${num(k.riskN)} vade`} onClick={() => go("yenileme", { gorunum: "liste" })} />
        {own ? <Kpi name="Yıllık değer" v={money(k.arr)} note={`${num(k.biz)} müşteri`} onClick={() => go("musteriler")} /> : <Kpi name="Onay bekleyen hakediş" v={money(sum(wait, (r) => r.net))} note={`${num(wait.length)} bayi, ${num(desk.decide.length)} karar`} onClick={() => go("hakedis")} />}
      </div>
      <Card className="p-tahsilat" light="tahsilat" name={<span className="fw-tac"><b>{money(tip.renew + tip.first)}</b><Up v={was.renew + was.first ? (tip.renew + tip.first) / (was.renew + was.first) - 1 : null} /><em>{monthDate(TIP).toLocaleDateString("tr", { month: "long" })} tahsilatı, geçen yıla göre</em></span>} side={MONEY_KEY}>
        <Columns months={months} tones={["var(--fr-renew)", "var(--fr-first)"]} card={monthCard()} label="Aylık tahsilat" onPick={(m) => go("tahsilat", { gorunum: "aylar", ay: m })} />
      </Card>
      <Card className="p-harita" name="Bayi ağı" light="harita" side={<More onClick={() => go("ag")}>Haritayı aç</More>}><MiniMap list={mineOnes} region={sift.bolge} /></Card>
      <Card className="p-isler" name={`Yapılacaklar`} light="isler" side={<More onClick={() => setQuery({ gorunum: "bugun" })}>{num(jobs.length)} iş</More>}><div className="fw-govde"><Jobs list={jobs} n={5} /></div></Card>
      <Best only={only} own={own} />
      <Card className="p-urun" name="Ürünler, 90 gün" light="urunler" side={<More onClick={() => go("urunler")}>Tümü</More>}><div className="fw-govde"><ProductRows only={only} /></div></Card>
      {!own && <Card className="p-satisci" name="Satışçılar, 90 gün" side={<More onClick={() => go("enler", { konu: "satisci" })}>Sıralama</More>}><Reps rep={sift.satisci} /></Card>}
      <Card className="p-akis" name="Son hareketler" side={<More onClick={() => setQuery({ gorunum: "bugun" })}>Tümü</More>}><div className="fw-govde"><Feed items={feed.filter((a) => names.has(a.dealer)).slice(0, 7)} /></div></Card>
    </div>
  )
}
const MOOD_TONE = { parlak: "var(--fv-cast)", dengeli: "var(--fv-cast)", sonuyor: "var(--ty-ink)", tomurcuk: "var(--fr-new)" }
export const pinOf = (d) => ({ id: d.id, lon: d.lon, lat: d.lat, plate: d.plate, label: d.name, tone: MOOD_TONE[d.mood], tip: `${d.name}: ${num(d.live)} abonelik` })
function MiniMap({ list, region }) {
  const ps = useSel(provinces), top = Math.max(1, ...ps.map((p) => p.live)), by = useMemo(() => new Map(ps.map((p) => [p.plate, p])), [ps]), pins = useMemo(() => list.map(pinOf), [list])
  const rise = useCallback((p) => by.get(p).live / top, [by, top]), tags = useMemo(() => [...ps].filter((p) => p.live && (!region || p.region === region)).sort((a, b) => b.live - a.live).slice(0, 5).map((p) => ({ plate: p.plate, text: num(p.live) })), [ps, region])
  return <Turkey fill={(p) => shade(by.get(p).live / top)} rise={rise} tags={region ? undefined : tags} region={region} pins={region ? pins : []} onProvince={(p) => go("ag", { il: p })} onPin={(id) => go(`bayiler/${id}`)} tip={(p) => { const x = by.get(p); return x.empty ? `${x.name}: bayi yok` : `${x.name}: ${num(x.live)} abonelik, ${num(x.dealers.length)} bayi` }} legend={["Az", "Çok abonelik", 0]} />
}
const TABS = [{ id: "bayi", label: "Bayi" }, { id: "musteri", label: "Müşteri" }, { id: "il", label: "İl" }]
function Best({ only, own }) {
  const [by, setBy] = useState(own ? "musteri" : "bayi"), list = useSel(board, by, 90, only).slice(0, 5), top = list[0]?.rev || 1
  return <Card className="p-enler" light="enler" name="En iyiler, 90 gün" side={!own && <Segmented size="sm" label="Konu" options={TABS} value={by} onChange={setBy} />}>
    <div className="fw-govde"><ul className="fw-sira" style={{ "--k": "1.25rem auto minmax(0,1fr) 4.75rem" }}>{list.map((r, i) => <li key={r.id}><button type="button" onClick={() => openRow(by, r)}><span className="fw-no">{i + 1}</span><Mark by={by} r={r} s={34} /><span className="fw-adc"><b>{r.name}</b><Fill v={r.rev / top} /></span><em>{money(r.rev)}<small><Up v={r.revGrowth} d={0} /></small></em></button></li>)}</ul></div>
    <footer className="fv-foot"><span>Tahsilata göre</span><More onClick={() => go("enler", { konu: by })}>Bütün sıralama</More></footer>
  </Card>
}
export function ProductRows({ only, span = 90 }) {
  const list = useSel(board, "urun", span, only), top = list[0]?.rev || 1
  return <ul className="fw-sira" style={{ "--k": "minmax(0,1fr) auto" }}>{list.map((r) => <li key={r.id}><button type="button" onClick={() => go(`urunler/${r.id}`)}><span className="fr-urs"><Prod i={r.k} s={30} sub={`${num(r.live)} abonelik`} /><Fill v={r.rev / top} tone={`var(--fr-p${r.k + 1})`} /></span><em>{money(r.rev)}<small><Up v={r.revGrowth} d={0} /></small></em></button></li>)}</ul>
}
function Reps({ rep }) {
  const list = useSel(reps, 90).filter((r) => !rep || r.id === rep)
  return <div className="fr-saticilar">{list.map((r) => <button key={r.id} type="button" onClick={() => go("bayiler", { satisci: r.id })}><Person name={r.name} sub={`${num(r.dealers.length)} bayi`} s={38} /><strong>{money(r.rev)}</strong><Up v={r.revGrowth} /><span className="fr-hedefi"><Fill v={r.fresh90 / r.target} tone={r.fresh90 >= r.target ? "var(--fv-pos)" : undefined} /><small>Hedefin {pct(r.fresh90 / r.target)}</small></span><small>{num(r.visits)} ziyaret{r.weak ? `, ${r.weak} bayi ilgi ister` : ""}</small></button>)}</div>
}

// ── Bugün ──
function Today({ sift }) {
  const jobs = useSel(jobsNow), plan = useSel(visitPlan), queue = useSel(renewals), all = useSel(activities), money30 = useSel(daily), [kind, setKind] = useState(null), [act, setAct] = useState(null), list = useSel(dealers), names = new Set(list.filter((d) => (!sift.bolge || d.region === sift.bolge) && (!sift.satisci || d.rep === sift.satisci)).map((d) => d.id)), feed = all.filter((a) => names.has(a.dealer)), shown = jobs.filter((j) => !kind || j.kind === kind)
  const week = Array.from({ length: 7 }, (_, d) => ({ d, date: dateOf(d), due: queue.filter((r) => r.due === d && names.has(r.dealer)), visits: plan.filter((v) => v.day === d && names.has(v.dealer)) })), peak = Math.max(1, ...week.map((x) => sum(x.due, (r) => r.amount)))
  return (
    <div className="fw-iki" style={{ "--yan": "minmax(20rem, 42%)" }}>
      <Card name={`${num(shown.length)} iş seni bekliyor`} light="isler" side={<Pills label="İş türü" value={kind} onPick={setKind} items={KINDS_OF.map((x) => ({ ...x, n: jobs.filter((j) => j.kind === x.id).length })).filter((x) => x.n)} />}><div className="fw-govde"><Jobs list={shown} big /></div></Card>
      <div className="fw-yig">
        <Card name="Önümüzdeki yedi gün" light="hafta" side={<Key items={[["Vadesi gelen tutar", "kutu", "var(--fv-bar)"], ["Ziyaret", "nokta", "var(--fr-new)"]]} />}>
          <div className="fr-hafta">{week.map((x) => { const v = sum(x.due, (r) => r.amount); return <button key={x.d} type="button" data-bugun={!x.d || undefined} onClick={() => go("yenileme", { gun: x.d })} data-tip={`${num(x.due.length)} yenileme, ${money(v)}${x.visits.length ? `; ${x.visits.map((z) => z.name).join(", ")} ziyareti` : ""}`}><small>{x.d ? x.date.toLocaleDateString("tr", { weekday: "short" }) : "Bugün"}</small><b>{x.date.getDate()}</b><i><u style={{ height: `${(v / peak) * 100}%` }} /></i><span>{num(x.due.length)}</span><em>{x.visits.slice(0, 3).map((z) => <i key={z.id} />)}</em></button> })}</div>
          <div className="fr-bugunku"><span>Bugün kasaya giren</span><b>{money(money30.get(0)?.v ?? 0)}</b><span>{num(money30.get(0)?.n ?? 0)} ödeme</span></div>
        </Card>
        <Card name="Sahadan haberler" light="akis" side={<Segmented size="sm" label="Tür" value={act ?? "hepsi"} onChange={(v) => setAct(v === "hepsi" ? null : v)} options={[{ id: "hepsi", label: "Tümü" }, ...["ziyaret", "telefon", "toplanti"].map((id) => ({ id, label: KINDS[id].label }))]} />}><div className="fw-govde"><Feed items={feed.filter((a) => !act || a.kind === act).slice(0, 40)} /></div></Card>
      </div>
    </div>
  )
}

// ── Değişim ──
const BYS = [{ id: "bolge", label: "Bölge" }, { id: "urun", label: "Ürün" }, { id: "satisci", label: "Satışçı" }], WHAT = [{ id: "abonelik", label: "Abonelik" }, { id: "tahsilat", label: "Tahsilat" }], SPAN = [{ id: "30", label: "30 gün" }, { id: "90", label: "90 gün" }, { id: "365", label: "12 ay" }]
function Shift({ only }) {
  const { query } = useRoute("genel"), by = query.kirilim ?? "bolge", what = query.neyin ?? "abonelik", span = +(query.sure ?? 90), money_ = what === "tahsilat", f = money_ ? money : num, a = (r) => (money_ ? r.revWas : r.was), b = (r) => (money_ ? r.rev : r.live)
  const rows = useSel(board, by === "bolge" ? "bayi" : by, span, only), ds = useSel(board, "bayi", span, only), all = useSel(dealers), region = new Map(all.map((d) => [d.id, d.region]))
  const groups = by === "bolge" ? [...rows.reduce((m, r) => { const k = region.get(r.id), x = m.get(k) ?? m.set(k, { id: k, name: k, a: 0, b: 0, fresh: 0, lost: 0 }).get(k); x.a += a(r); x.b += b(r); x.fresh += r.fresh; x.lost += r.lost; return m }, new Map()).values()] : rows.map((r) => ({ id: r.id, name: r.name.split(" ")[0], full: r.name, a: a(r), b: b(r), fresh: r.fresh, lost: r.lost }))
  const from = sum(groups, (g) => g.a), to = sum(groups, (g) => g.b), fresh = sum(groups, (g) => g.fresh), lost = sum(groups, (g) => g.lost), list = ds.map((r) => ({ ...r, diff: b(r) - a(r) })).filter((r) => a(r) > 0).sort((x, y) => y.diff - x.diff), ups = list.filter((r) => r.diff > 0).slice(0, 8), downs = list.filter((r) => r.diff < 0).reverse().slice(0, 8), peak = Math.max(1, ...[...ups, ...downs].map((r) => Math.abs(r.diff)))
  const steps = [{ label: money_ ? "Önceki dönem" : `${span} gün önce`, v: from, kind: "tam", tone: "var(--fv-rest)" }, ...groups.map((g) => ({ label: g.name, v: g.b - g.a, kind: g.b >= g.a ? "art" : "az", note: g.a ? signed(pct)((g.b - g.a) / g.a) : "yeni", tip: `${g.full ?? g.name}: ${f(g.a)} → ${f(g.b)}`, g })).sort((x, y) => y.v - x.v), { label: money_ ? "Bu dönem" : "Bugün", v: to, kind: "tam", tone: "var(--fv-cast)" }]
  const Side = ({ rows: xs, up }) => <ul className="fw-sira" style={{ "--k": "minmax(0,1.1fr) minmax(3rem,1fr) 4.25rem" }}>{xs.map((r) => <li key={r.id}><button type="button" onClick={() => go(`bayiler/${r.id}`)}><Dealer d={all.find((d) => d.id === r.id)} link={false} /><Fill v={Math.abs(r.diff) / peak} tone={up ? "var(--fv-pos)" : "var(--fv-neg)"} /><em>{signed(f)(r.diff)}<small>{signed(pct)(r.diff / a(r))}</small></em></button></li>)}{!xs.length && <li className="fw-bos">{up ? "Büyüyen bayi yok" : "Küçülen bayi yok"}</li>}</ul>
  return (
    <div className="fw-yig" style={{ "--r": "minmax(17rem, 1.15fr) minmax(15rem, 1fr)" }}>
      <Card light="kopru" name={<span className="fw-tac"><b>{signed(f)(to - from)}</b><Up v={from ? to / from - 1 : null} /><em>{money_ ? "tahsilat farkı" : `${num(fresh)} yeni, ${num(lost)} kaçan`}</em></span>} side={<><Segmented size="sm" label="Ölçü" options={WHAT} value={what} onChange={(v) => setQuery({ neyin: v })} /><Segmented size="sm" label="Kırılım" options={BYS} value={by} onChange={(v) => setQuery({ kirilim: v })} /><Segmented size="sm" label="Dönem" options={SPAN} value={String(span)} onChange={(v) => setQuery({ sure: v })} /></>}>
        <Bridge steps={steps} f={f} from={0.93} label="Değişimin kaynağı" onPick={(x) => x.g && (by === "bolge" ? setQuery({ bolge: x.g.id }) : openRow(by, x.g))} />
      </Card>
      <div className="fw-iki" style={{ "--yan": "minmax(0, 1fr)" }}>
        <Card name="En çok büyüyen bayiler" light="buyuyen"><div className="fw-govde"><Side rows={ups} up /></div></Card>
        <Card name="En çok küçülen bayiler" light="kuculen" side={<Button size="sm" kind="ghost" onClick={() => go("bayiler", { durum: "sonuyor" })}>İlgi isteyenler</Button>}><div className="fw-govde"><Side rows={downs} /></div></Card>
      </div>
    </div>
  )
}
