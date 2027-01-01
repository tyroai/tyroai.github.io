// Hakediş: Tablo onaylatır, Adımlar kimde beklediğini gösterir, Döküm paranın nasıl oluştuğunu anlatır.
import { useMemo, useState } from "react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import PrinterIcon from "@hugeicons/core-free-icons/PrinterIcon"
import { Button, Face, Menu, money, moneyFull, num, Select, toast, useRoute } from "@tyro/ui"
import { PEOPLE } from "@tyro/world"
import { approve, dealers, LAST, monthDate, monthFrom, monthKey, needsEye, NOW, payoutDesk, payouts, payoutSeries, PAYOUT_STATES, STEPS, TIERS, useSel, view } from "@/state/index.js"
import { monthXlsx } from "@/export/payouts.js"
import { Print } from "@/export/Print.jsx"
import { Bar, Card, Dealer, finder, None, Page, REGION_PICK, Stars, State, Table, Up, useLook, useSift } from "@/look/parts.jsx"
import { Lanes, PickBar, pickColumn, Strip, usePicks } from "@/look/desk.jsx"
import { Bar as Fill, Bridge, Columns } from "@/look/charts.jsx"
import { Path, Payslip, PayState } from "./Payslip.jsx"
import "./Payouts.css"

const LOOKS = [{ id: "tablo", label: "Tablo" }, { id: "adimlar", label: "Adımlar" }, { id: "dokum", label: "Döküm" }], GATE = STEPS.findIndex((s) => s.id === "onay")
const TIER_PICK = { key: "kademe", label: "Kademe", all: "Bütün kademeler", options: TIERS.map((t) => t.id) }, sumOf = (xs, k = "net") => xs.reduce((s, r) => s + r[k], 0), long = (m) => monthDate(m).toLocaleDateString("tr", { month: "long", year: "numeric" })
const pass = (rows) => toast(rows.length > 1 ? `${num(rows.length)} hakediş onaylandı, ${money(sumOf(rows))}` : `${rows[0].name} onaylandı`, { undo: approve(rows.map((r) => r.id)) })

/** Adres: hakedis / 2026-12 / b-12 */
export function Payouts({ parts, query, go }) {
  const sift = useSift(), { query: q2 } = useRoute("genel"), [look, setLook] = useLook("hakedis", LOOKS), m = monthFrom(parts[1]) ?? LAST, rows = useSel(payouts, m), before = useSel(payouts, Math.max(0, m - 1)), desk = useSel(payoutDesk, m), own = view.use((v) => v.dealer) != null, [paper, setPaper] = useState(null), ok = finder(sift.q)
  const to = (month, dealer) => go(["hakedis", monthKey(month), dealer].filter(Boolean).join("/"), query, { replace: !!dealer === !!parts[2] }), past = useMemo(() => new Map(before.map((r) => [r.dealer, r.net])), [before]), base = rows.filter((r) => (!sift.bolge || r.region === sift.bolge) && (!sift.kademe || r.tier === sift.kademe) && ok(r.name, r.region, PAYOUT_STATES[r.status].label)), eye = base.filter(needsEye), list = base.filter((r) => !sift.durum || (sift.durum === "karar" ? needsEye(r) : r.status === sift.durum)), p = parts[2] ? rows.find((r) => r.dealer === parts[2]) : null
  const ready = own ? [] : desk.ready.filter((r) => base.includes(r)), waiting = base.filter((r) => r.status === "onay"), paid = base.filter((r) => r.step === STEPS.length - 1), total = sumOf(base), was = base.reduce((s, r) => s + (past.get(r.dealer) ?? 0), 0), only = (k) => () => sift.set({ durum: sift.durum === k ? null : k }), View = { tablo: own ? MyMonths : Sheet, adimlar: Steps, dokum: Breakdown }[look]
  return (
    <Page name="Hakediş" sub={`${own ? long(m) : `${num(base.length)} bayi`}${m === NOW ? ", ay sürüyor" : ""}`} looks={own ? [LOOKS[0], LOOKS[2]] : LOOKS} look={look} onLook={setLook}
      acts={<><div className="hk-ay"><Button kind="ghost" size="sm" icon={ArrowLeft01Icon} aria-label="Önceki ay" tip="Önceki ay" disabled={m <= 0} onClick={() => to(m - 1)} /><Select label="Ay" value={String(m)} options={Array.from({ length: NOW + 1 }, (_, i) => ({ id: String(NOW - i), label: long(NOW - i) }))} onChange={(v) => to(+v)} /><Button kind="ghost" size="sm" icon={ArrowRight01Icon} aria-label="Sonraki ay" tip="Sonraki ay" disabled={m >= NOW} onClick={() => to(m + 1)} /></div>
        <Menu align="end" label="Ay işlemleri" items={[{ id: "x", label: "Excel indir", icon: Download04Icon, run: () => monthXlsx(monthKey(m), list) }, { id: "y", label: "Yazdır", icon: PrinterIcon, run: () => setPaper(list) }]}><Button icon={MoreHorizontalIcon} aria-label="Ay işlemleri" /></Menu></>}
      bar={<>{!own && <Bar sift={sift} find={!own && "Bayi ara"} picks={own ? [] : [REGION_PICK, TIER_PICK]} end={ready.length > 0 && <Button kind="ink" tip={eye.length ? `${num(eye.length)} hakediş ayrı karar ister` : undefined} onClick={() => pass(ready)}>{num(ready.length)} hakedişi onayla</Button>} />}
        <Strip items={[
          { id: "net", name: "Net hakediş", v: money(total), up: m > 0 && m < NOW && was > 0 && <Up v={total / was - 1} />, note: m > 0 ? "geçen aya göre" : null },
          { id: "onay", name: own ? "Onay bekliyor" : "Onayını bekliyor", v: num(waiting.length), note: money(sumOf(waiting)), tone: waiting.length ? "uyari" : undefined, on: sift.durum === "onay", onClick: only("onay") },
          { id: "karar", name: "Karar ister", v: num(eye.length), note: "itiraz ya da sıra dışı iade", tone: eye.length ? "kotu" : undefined, on: sift.durum === "karar", onClick: only("karar") },
          { id: "odeme", name: "Ödemede", v: num(base.filter((r) => r.status === "odeme").length), note: money(sumOf(base.filter((r) => r.status === "odeme"))), on: sift.durum === "odeme", onClick: only("odeme") },
          { id: "odendi", name: "Ödendi", v: num(paid.length), note: money(sumOf(paid)), tone: paid.length ? "iyi" : undefined, on: sift.durum === "odendi", onClick: only("odendi") },
          { id: "iade", name: "İade kesintisi", v: money(sumOf(base, "claw")), note: `payın %${(sumOf(base, "claw") / Math.max(1, sumOf(base, "gross")) * 100).toFixed(1).replace(".", ",")}` },
        ]} /></>}>
      {base.length ? <View {...{ rows, list, base, m, past, sift, own, to, q: q2 }} /> : <Card><None onClear={sift.clear} /></Card>}
      {p && <Payslip p={p} onClose={() => to(m)} onMonth={(n) => to(n, p.dealer)} onPrint={(x) => setPaper([x])} />}
      {paper && <Print rows={paper} onDone={() => setPaper(null)} />}
    </Page>
  )
}

// ── Tablo ──
function Sheet({ list, m, past, sift, own, to }) {
  const can = (r) => !own && r.status === "onay" && !needsEye(r), able = useMemo(() => list.filter(can), [list, own]), [on, picks] = usePicks(able), all = useSel(dealers), by = useMemo(() => new Map(all.map((d) => [d.id, d])), [all]), top = Math.max(1, ...list.map((r) => r.net)) // eslint-disable-line
  const cash = (key, title, width, minus) => ({ key, title, right: true, width, render: (r) => (r[key] ? `${minus ? "−" : ""}${moneyFull(r[key])}` : <span className="ty-3">–</span>), total: (xs) => `${minus ? "−" : ""}${money(sumOf(xs, key))}` })
  const columns = [
    ...(able.length ? [pickColumn(picks, { can })] : []),
    { key: "name", title: "Bayi", width: "16%", render: (r) => <Dealer d={by.get(r.dealer) ?? all[0]} link={false} s={32} /> },
    { key: "tier", title: "Kademe", width: "6%", get: (r) => TIERS.findIndex((t) => t.id === r.tier), render: (r) => <Stars tier={r.tier} /> },
    cash("first", "İlk satış payı", "9%"), cash("renew", "Yenileme payı", "9%"), cash("bonus", "Prim", "7%"),
    { ...cash("cut", "Kesinti", "9%", true), render: (r) => <span className="hk-kesinti" data-t={r.odd || undefined} data-tip={r.odd ? `İade olağanın ${Math.round(r.times)} katı` : `Marka ${moneyFull(r.brand)}, iade ${moneyFull(r.claw)}`}>{r.cut ? `−${moneyFull(r.cut)}` : "–"}</span> },
    { key: "net", title: "Net", right: true, width: "14%", render: (r) => <span className="by-para"><Fill v={r.net / top} /><b>{moneyFull(r.net)}</b></span>, total: (xs) => money(sumOf(xs)) },
    ...(m > 0 && m < NOW ? [{ key: "up", title: "Değişim", right: true, width: "7%", tip: "Geçen aya göre", get: (r) => (past.get(r.dealer) ? r.net / past.get(r.dealer) - 1 : null), render: (r) => (past.get(r.dealer) ? <Up v={r.net / past.get(r.dealer) - 1} d={0} /> : <span className="ty-3">–</span>) }] : []),
    { key: "status", title: "Durum", width: "13%", get: (r) => PAYOUT_STATES[r.status].label, render: (r) => <PayState r={r} /> },
    { key: "step", title: "Adım", width: "6%", render: (r) => <Path r={r} /> },
  ]
  return (
    <Card light="hakedis-tablo">{list.length ? <Table label="Hakediş" min={70} rows={list} columns={columns} sortBy={["net", -1]} onPick={(r) => to(m, r.dealer)} /> : <None onClear={sift.clear} />}
      <PickBar n={on.length} text={money(sumOf(on))} onClear={picks.clear}><button type="button" onClick={() => { pass(on); picks.clear() }}>Onayla</button><button type="button" onClick={() => monthXlsx(monthKey(m), on)}>Excel</button></PickBar>
      <footer className="fv-foot"><span>{num(list.length)} bayi</span><span>Satıra basınca hakedişin dökümü açılır</span></footer>
    </Card>
  )
}

/** Bayi gözü: kendi hakedişleri ay ay */
function MyMonths({ rows, m, to }) {
  const list = useMemo(() => Array.from({ length: NOW + 1 }, (_, i) => payouts(NOW - i)[0]).filter((r) => r && r.ciro > 0), [rows]), top = Math.max(1, ...list.map((r) => r.net)) // eslint-disable-line
  const cash = (key, title, minus) => ({ key, title, right: true, width: "12%", render: (r) => (r[key] ? `${minus ? "−" : ""}${moneyFull(r[key])}` : <span className="ty-3">–</span>), total: (xs) => `${minus ? "−" : ""}${money(sumOf(xs, key))}` })
  const columns = [{ key: "m", title: "Ay", width: "15%", render: (r) => <b>{long(r.m)}</b> }, cash("first", "İlk satış payı"), cash("renew", "Yenileme payı"), cash("bonus", "Prim"), cash("cut", "Kesinti", true), { key: "net", title: "Net", right: true, width: "19%", render: (r) => <span className="by-para"><Fill v={r.net / top} /><b>{moneyFull(r.net)}</b></span>, total: (xs) => money(sumOf(xs)) }, { key: "status", title: "Durum", width: "13%", get: (r) => PAYOUT_STATES[r.status].label, render: (r) => <PayState r={r} /> }, { key: "step", title: "Adım", width: "7%", render: (r) => <Path r={r} /> }]
  return <Card light="hakedis-tablo"><Table label="Hakedişlerin" min={56} rows={list} columns={columns} sortBy={["m", -1]} picked={list.find((r) => r.m === m)?.id} onPick={(r) => to(r.m, r.dealer)} /><footer className="fv-foot"><span>{num(list.length)} ay</span><span>Satıra basınca hakedişin dökümü açılır</span></footer></Card>
}

// ── Adımlar ──
const face = (n) => PEOPLE.find((p) => p.name === n)?.photo, HUE = ["var(--fv-rest)", "var(--fr-new)", "var(--fv-warn)", "var(--fv-bar)", "var(--fv-pos)"]
function Steps({ list, m, own, to }) {
  const all = useSel(dealers), by = useMemo(() => new Map(all.map((d) => [d.id, d])), [all]), lanes = m === NOW ? [{ id: "birikiyor", step: -1, name: "Birikiyor", tone: HUE[0], note: money(sumOf(list)), items: list }] : STEPS.map((s, i) => { const items = list.filter((r) => r.step === i).sort((a, b) => needsEye(b) - needsEye(a) || b.net - a.net), ready = items.filter((r) => r.status === "onay" && !needsEye(r)); return { id: s.id, step: i, name: s.label, tone: HUE[i], items, note: items.length ? money(sumOf(items)) : "", mark: s.who ? <Face name={s.who} photo={face(s.who)} size={22} tip={s.who} /> : undefined, act: i === GATE && !own && ready.length > 1 ? <Button size="sm" kind="ink" onClick={() => pass(ready)}>{num(ready.length)} onayla</Button> : null } })
  return <div data-light="hakedis-adim" className="hk-adim"><Lanes label="Onay adımları" lanes={lanes} empty="Burada bekleyen yok" can={(r, l) => !own && l.step === r.step + 1 && !r.hold && r.status !== "itiraz"} onDrop={own ? undefined : (r) => pass([r])} card={(r) => (
    <button type="button" onClick={() => to(m, r.dealer)}>
      <span className="fr-satir"><Dealer d={by.get(r.dealer) ?? all[0]} link={false} s={30} /></span>
      <span className="fr-satir"><b>{moneyFull(r.net)}</b>{needsEye(r) ? <State t={r.status === "itiraz" ? "uyari" : "kotu"}>{r.status === "itiraz" ? "İtiraz" : r.hold ? "İncelemede" : "Sıra dışı iade"}</State> : <Stars tier={r.tier} />}</span>
    </button>)} /></div>
}

// ── Döküm ──
function Breakdown({ list, m, to }) {
  const all = useSel(dealers), by = useMemo(() => new Map(all.map((d) => [d.id, d])), [all]), years = useSel(payoutSeries), s = (k) => sumOf(list, k), full = list.length === useSel(payouts, m).length, rows = [...list].sort((a, b) => b.net - a.net), top = rows[0]?.net || 1, adjust = s("adjust"), carry = s("carry")
  const steps = [{ label: "İlk satış", v: s("first"), kind: "art", tone: "var(--fr-first)", note: money(s("sales")) }, { label: "Yenileme", v: s("renew"), kind: "art", tone: "var(--fr-renew)", note: money(s("renewals")) }, { label: "Prim", v: s("bonus"), kind: "art", tone: "var(--fv-pos)", note: `${num(list.filter((r) => r.bonus).length)} bayi` }, { label: "Marka katkısı", v: s("brand"), kind: "az", tone: "var(--fv-rest)", note: "cironun %4,5'i" }, { label: "İade", v: s("claw"), kind: "az", note: `${num(list.filter((r) => r.claw).length)} bayi` }, ...(adjust ? [{ label: "Düzeltme", v: adjust, kind: adjust > 0 ? "art" : "az", note: "itiraz kararı" }] : []), ...(carry ? [{ label: "Devir", v: carry, kind: carry > 0 ? "art" : "az", tone: "var(--fv-rest)", note: "açık hesap" }] : []), { label: "Net", v: s("net"), kind: "tam", tone: "var(--fv-cast)", note: `${num(list.length)} bayi` }]
  return (
    <div className="fr-iki" style={{ "--yan": "22rem" }}>
      <div className="fr-yig" style={{ "--r": "minmax(0, 1.25fr) minmax(0, 1fr)" }}>
        <Card name={`${long(m)} hakedişi nasıl oluştu?`} light="hakedis-dokum"><Bridge steps={steps} label="Hakedişin kalemleri" /></Card>
        <Card name="Aylık net hakediş" side={<span className="ty-3 ty-s">{full ? "aya basınca o ay açılır" : "bütün ağ"}</span>}><Columns months={years.slice(Math.max(0, NOW - 17)).map((x) => ({ m: x.m, parts: [x.net], was: null }))} tones={["var(--fv-bar)"]} on={m} onPick={(n) => to(n)} half label="Aylık net hakediş" /></Card>
      </div>
      <Card name="Kime ne kadar?" side={<span className="ty-3 ty-s">{num(rows.length)} bayi</span>}><div className="fr-govde"><ul className="fr-sira" style={{ "--k": "minmax(0,1.25fr) minmax(2.5rem,1fr) 4.5rem" }}>{rows.map((r) => <li key={r.id}><button type="button" onClick={() => to(m, r.dealer)}><Dealer d={by.get(r.dealer) ?? all[0]} link={false} s={30} /><Fill v={r.net / top} /><em>{money(r.net)}</em></button></li>)}</ul></div></Card>
    </div>
  )
}
