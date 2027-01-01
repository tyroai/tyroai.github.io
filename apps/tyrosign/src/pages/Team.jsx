// Ekip: kimin imzası güncel, kiminki eski ya da eksik; kim için ne yapılacak. Adres: #/ekip?gorunum=kartlar&durum=eski&neden=unvan · #/ekip/<kimlik>
import { useCallback, useEffect, useMemo } from "react"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import { COMPANIES } from "@tyro/world"
import { Button, day, Face, num, pct, rel, Segmented, toast, usePhone } from "@tyro/ui"
import { Card, Export, None, Page, Section, Table } from "@tyro/ui/look.jsx"
import { Bar, PickBar, pickColumn, SiftBar, Strip, usePicks } from "@tyro/ui/work.jsx"
import { Mark, pal } from "../brand/index.js"
import { Surface } from "../cards/index.jsx"
import { brand, counts, refresh, remind, remindedAt, SEEDS, STATUS, team, useSign } from "../state/index.js"
import { PersonLens } from "../lens/Person.jsx"
import { finder, setQuery, Status, Tip, useLook, useSift } from "../look/parts.jsx"
import { Reach } from "./Team.reach.jsx"
import { Safe } from "./Team.safe.jsx"
import "./Team.css"

const LOOKS = [{ id: "kisiler", label: "Kişiler" }, { id: "kartlar", label: "Kartlar" }, { id: "birimler", label: "Birimler" }]
const WHY = { telefon: "Cep numarası yok", alan: "Eksik alan", muhursuz: "Hiç yayınlanmadı", unvan: "Yeni unvan", taslak: "Yeni bilgi", afis: "Eski afiş", marka: "Eski marka", koyu: "Koyuda kayıp" }
const RANK = { eksik: 0, eski: 1, guncel: 2 }, tr = (a, b) => a.localeCompare(b, "tr")
/** Benim güncelleyebildiğim: geride kalmış ve zorunlu alanı tam. Alanı eksik olana hatırlatılır */
const ready = (p) => p.status !== "guncel" && !p.missing.length
export const mailTo = (href) => { const a = document.createElement("a"); a.href = href; a.click() }
export const update = (ids) => { const r = refresh(ids); if (r.undo) toast(r.done.length > 1 ? `${r.done.length} imza güncellendi` : `${team().find((p) => p.id === r.done[0]).first} güncellendi`, { undo: r.undo }) }
export const nudge = (ids) => { const r = remind(ids); mailTo(r.href); toast(ids.length > 1 ? `Hatırlatma taslağı hazır, ${ids.length} kişi` : "Hatırlatma taslağı hazır", { undo: r.undo }) }

/** Satırdaki tek iş */
function Job({ p }) {
  if (p.status === "guncel") return null
  if (ready(p)) return <Button size="sm" tip="Yeni hâlini yayına al" onClick={(e) => { e.stopPropagation(); update([p.id]) }}>Güncelle</Button>
  const at = remindedAt(p.id)
  return <Button size="sm" kind={at ? "ghost" : "soft"} tip={at ? `${day(at)}, yeniden hatırlat` : "Eksiğini tamamlaması için e-posta taslağı"} onClick={(e) => { e.stopPropagation(); nudge([p.id]) }}>{at ? "Hatırlatıldı" : "Hatırlat"}</Button>
}
const Why = ({ p }) => p.reasons.length > 0 && <span data-tip={p.reasons.map((r) => r.tip).join(". ")}>{p.reasons[0].label}{p.reasons.length > 1 && <small className="ty-3"> +{p.reasons.length - 1}</small>}</span>

export default function Team({ parts, go }) {
  const s = useSign(), phone = usePhone(), sift = useSift(), [look, setLook] = useLook("ekip", LOOKS), c = counts(), id = SEEDS.has(parts[1]) ? parts[1] : null
  const base = useMemo(() => { const ok = finder(sift.q); return team().filter((p) => (!sift.sirket || p.companyId === sift.sirket) && (!sift.birim || p.dept === sift.birim) && (!sift.neden || p.reasons.some((r) => r.id === sift.neden)) && ok(p.name, p.role, p.companyName, p.dept, p.city)).sort((a, b) => RANK[a.status] - RANK[b.status] || ((a.seal?.at ?? "") < (b.seal?.at ?? "") ? -1 : 1)) }, [s, sift.q, sift.sirket, sift.birim, sift.neden])
  const state = STATUS[sift.durum] ? sift.durum : null, rows = useMemo(() => (state ? base.filter((p) => p.status === state) : base), [base, state])
  const n = (k) => base.filter((p) => p.status === k).length, late = rows.filter((p) => p.status !== "guncel"), can = late.filter(ready), all = team()
  const [sel, picks] = usePicks(rows), selCan = sel.filter(ready), selLate = sel.filter((p) => p.status !== "guncel")
  const open = (k) => setRoute(go, `ekip/${k}`), close = useCallback(() => setRoute(go, "ekip"), [go])
  // Esc önce merceği kapatır, sonra seçimi bırakır
  useEffect(() => { if (!sel.length || id) return undefined; const f = (e) => { if (e.key === "Escape" && !e.defaultPrevented) picks.clear() }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f) }, [sel.length, id]) // eslint-disable-line
  const only = (k) => sift.set({ durum: state === k ? null : k }), opts = (f, label) => [...new Map(all.map((p) => [f(p), label(p)]))].map(([k, l]) => ({ id: k, label: l })).sort((a, b) => tr(a.label, b.label))
  const why = Object.keys(WHY).map((k) => ({ id: k, label: WHY[k], n: all.filter((p) => p.reasons.some((r) => r.id === k)).length })).filter((x) => x.n || x.id === sift.neden)
  const View = { kisiler: People, kartlar: Cards, birimler: Units }[look]
  return (
    <>
      <Page name="Ekip" sub={`İmzaların ${pct(c.rate)} kadarı güncel`} className={`sge is-${look}`} looks={LOOKS} look={look} onLook={setLook} flow={look === "kartlar" || phone}
        acts={<>
          <Export file="tyro Sign ekip" sheet="Ekip" rows={rows} columns={[{ key: "name", title: "Ad", width: 24 }, { key: "role", title: "Unvan", width: 32 }, { key: "companyName", title: "Şirket", width: 18 }, { key: "dept", title: "Birim", width: 18 }, { key: "durum", title: "Durum", width: 12, get: (p) => STATUS[p.status] }, { key: "neden", title: "Neden", width: 30, get: (p) => p.reasons.map((r) => r.label).join(", ") }, { key: "surum", title: "Marka sürümü", width: 14, get: (p) => p.seal?.brandNo ?? "" }, { key: "tarih", title: "Son güncelleme", width: 16, get: (p) => (p.seal ? day(p.seal.at) : "") }, { key: "mail", title: "E-posta", width: 34 }]} />
          <Button icon={Mail01Icon} tip={late.length ? `${late.length} kişiye e-posta taslağı` : undefined} aria-label="Hatırlat" disabled={!late.length} onClick={() => nudge(late.map((p) => p.id))}>{phone ? null : "Hatırlat"}</Button>
          <span data-light="ekip-muhurle"><Button kind="ink" disabled={!can.length} tip={can.length < late.length ? `${late.length - can.length} kişinin bilgisi eksik, onlara hatırlat` : "Yeni hâllerini yayına al"} onClick={() => update(can.map((p) => p.id))}>Hepsini güncelle{can.length > 0 && <span className="sge-n ty-tab">{can.length}</span>}</Button></span>
        </>}
        bar={<>
          <Strip items={[
            { id: "hepsi", name: "Kişi", v: num(base.length), note: `${new Set(base.map((p) => p.companyId)).size} şirket`, on: !state, onClick: () => sift.set({ durum: null }), tip: "Herkesi göster" },
            { id: "guncel", name: "Güncel", v: num(n("guncel")), note: base.length ? `${pct(n("guncel") / base.length)} kadarı` : "", on: state === "guncel", onClick: () => only("guncel"), tip: "Yayındaki imzası bugünkü bilgisiyle aynı" },
            { id: "eski", name: "Eski", v: num(n("eski")), note: "Sen güncelleyebilirsin", on: state === "eski", onClick: () => only("eski"), tip: "Bilgisi, afişi ya da marka değişti; yayındaki imza eskisi" },
            { id: "eksik", name: "Eksik", v: num(n("eksik")), note: "Bilgi bekliyor", on: state === "eksik", onClick: () => only("eksik"), tip: "Zorunlu alanı boş ya da imzası hiç yayınlanmadı" },
          ]} />
          <SiftBar sift={sift} find="Kişi, görev, şehir ara" picks={[{ key: "sirket", label: "Şirket", all: "Bütün şirketler", options: opts((p) => p.companyId, (p) => p.companyName) }, { key: "birim", label: "Birim", all: "Bütün birimler", options: opts((p) => p.dept, (p) => p.dept) }, { key: "neden", label: "Neden", all: "Bütün nedenler", options: why.map((x) => ({ id: x.id, label: `${x.label} (${x.n})` })) }]} end={look === "birimler" ? <Split /> : null} />
        </>}
        hint={<Tip page="ekip" />}>
        {!rows.length ? <Card><None onClear={sift.clear}>{state === "guncel" ? "Burada henüz kimse güncel değil" : "Aramana uyan kişi yok"}</None></Card> : <View rows={look === "birimler" ? base : rows} {...{ picks, open, id, phone }} bar={<PickBar n={sel.length} text={selCan.length < selLate.length ? `${selLate.length - selCan.length} kişinin bilgisi eksik` : undefined} onClear={picks.clear}>
          <button type="button" data-ana="" disabled={!selCan.length} onClick={() => { update(selCan.map((p) => p.id)); picks.clear() }}>Güncelle {selCan.length || ""}</button>
          <button type="button" disabled={!selLate.length} onClick={() => { nudge(selLate.map((p) => p.id)); picks.clear() }}>Hatırlat {selLate.length || ""}</button>
        </PickBar>} />}
      </Page>
      <PersonLens id={id} order={rows} onClose={close} go={go} />
    </>
  )
}
/** Süzgeç ve görünüm adreste kalır, yalnız açık kişi değişir */
export const setRoute = (go, to) => go(to, Object.fromEntries(new URLSearchParams(location.hash.split("?")[1] ?? "")))

// ── Kişiler ──
function People({ rows, picks, open, id, phone, bar }) {
  if (phone) return <Card light="liste"><ul className="sge-liste">{rows.map((p) => <li key={p.id} data-light={`kisi-${p.id}`}><button type="button" onClick={() => open(p.id)}><Face name={p.name} photo={p.photo} size={40} tip={false} /><span><b>{p.name}</b><small>{p.companyName}, {p.dept}</small><small className="sge-hal"><Status of={p} />{p.reasons[0]?.label}</small></span></button><Job p={p} /></li>)}</ul></Card>
  const columns = [
    pickColumn(picks),
    { key: "name", title: "Kişi", width: "24%", render: (p) => <span className="fw-kim" data-light={`kisi-${p.id}`}><Face name={p.name} photo={p.photo} size={34} tip={false} /><span><b>{p.name}</b><small>{p.role}</small></span></span> },
    { key: "companyName", title: "Şirket", width: "16%", render: (p) => <span className="sge-yer"><span>{p.companyName}</span><small>{p.dept}</small></span> },
    { key: "status", title: "İmza", width: "11%", get: (p) => RANK[p.status], render: (p) => <Status of={p} /> },
    { key: "neden", title: "Neden", width: "18%", get: (p) => p.reasons[0]?.label ?? "", render: (p) => <Why p={p} /> },
    { key: "at", title: "Son güncelleme", width: "13%", get: (p) => p.seal?.at ?? null, render: (p) => (p.seal ? <span data-tip={day(p.seal.at)}>{rel(p.seal.at)}</span> : <span className="ty-3">Hiç</span>) },
    { key: "is", title: "", sort: false, right: true, width: "7rem", get: () => "", render: (p) => <Job p={p} /> },
  ]
  return <Card light="liste"><Table label="Ekip" min={62} rows={rows} columns={columns} picked={id} onPick={(p) => open(p.id)} />{bar}</Card>
}

// ── Kartlar: yaka kartları askıda. Güncel olan renkli, eskisi solgun, eksiği kesik ──
function Cards({ rows, open, id }) {
  const firms = COMPANIES.map((f) => ({ f, l: rows.filter((p) => p.companyId === f.id) })).filter((x) => x.l.length).sort((a, b) => b.l.length - a.l.length), looks = brand().companies
  return firms.map(({ f, l }) => { const ok = l.filter((p) => p.status === "guncel").length; return (
    <Section key={f.id} className="sge-firma" light={`firma-${f.id}`} name={<span className="sg-bas" style={{ color: pal(looks[f.id].palette).accent }}><Mark company={f.id} size={20} color="currentColor" /><span>{f.short}</span></span>} note={ok === l.length ? "Herkes güncel" : `${l.length} kişi, ${l.length - ok} imza geride`}>
      <div className="sge-aski">{l.map((p) => <button key={p.id} type="button" className="sge-kart" data-light={`kisi-${p.id}`} data-s={p.status} data-gap={!p.seal ? "bos" : p.missing.length ? "kesik" : undefined} data-on={id === p.id || undefined} aria-label={`${p.name}, ${STATUS[p.status]}`} style={{ "--tone": pal(p.palette).accent }} onClick={() => open(p.id)}>
        <span className="sge-govde"><i className="sge-ip" /><span className="sge-yuz"><Safe tone={pal(p.palette).tint} ratio={54 / 86}><Surface identity={p} surface="badge" label="" /></Safe></span><i className="sge-cut" /></span>
        <span className="sge-alt"><Status of={p} /><small>{p.reasons[0]?.label ?? p.dept}</small></span>
      </button>)}</div>
    </Section>) })
}

// ── Birimler: en geride kalan üstte, basınca o birimin kişileri ──
const SPLIT = [{ id: "birim", label: "Birim" }, { id: "sirket", label: "Şirket" }]
const splitOf = (q) => (q === "sirket" ? "sirket" : "birim")
function Split() { const { diz } = useSift(); return <Segmented label="Neye göre" options={SPLIT} value={splitOf(diz)} onChange={(v) => setQuery({ diz: v === "birim" ? null : v })} /> }
function Units({ rows }) {
  const by = splitOf(useSift().diz), m = new Map()
  for (const p of rows) { const k = by === "sirket" ? p.companyId : p.dept; if (!m.has(k)) m.set(k, { id: k, name: by === "sirket" ? p.companyName : p.dept, n: 0, ok: 0 }); const u = m.get(k); u.n++; if (p.status === "guncel") u.ok++ }
  const list = [...m.values()].sort((a, b) => a.ok / a.n - b.ok / b.n || b.n - a.n)
  return (
    <div className="fw-iki" style={{ "--yan": "25rem" }}>
      <Card light="birimler" name="En geride kalan üstte"><div className="fw-govde"><ul className="fw-sira sge-birim" style={{ "--k": "minmax(8rem,1fr) minmax(5rem,1.4fr) 3rem 7.5rem" }}>{list.map((u) => <li key={u.id}><button type="button" data-tip="Kişilerini göster" onClick={() => setQuery({ gorunum: "kisiler", [by]: u.id, diz: null, durum: null }, { replace: false })}><b>{u.name}</b><Bar v={u.ok / u.n} /><em>{pct(u.ok / u.n)}</em><small>{u.ok === u.n ? "Hepsi güncel" : `${u.n} kişiden ${u.n - u.ok} geride`}</small></button></li>)}</ul></div></Card>
      <Reach />
    </div>
  )
}
