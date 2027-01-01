// Projeler: liste, zaman çizelgesi ve nakış kartları. Satıra basınca projenin kendi sayfası açılır.
import { useMemo, useState } from "react"
import { Faces, num, usePhone } from "@tyro/ui"
import { LAST, MEMBER, dateAt, openProject, usePlan, when } from "@/state/index.js"
import { AREA_PICK, Bar, Card, Export, Health, Key, None, Page, Pills, Progress, Proj, Table, days, healthOf, hitsOf, useLook, useProjects } from "@/look/parts.jsx"
import { Gantt } from "@/look/Gantt.jsx"
import { Cloth } from "@/look/Cloth.jsx"
import { useSift } from "@/state/route.js"
import "./pages.css"

const LOOKS = [{ id: "liste", label: "Liste" }, { id: "cizelge", label: "Zaman çizelgesi" }, { id: "kartlar", label: "Kartlar" }]
const KIND = [{ id: "suruyor", label: "Sürüyor", tone: "var(--fv-cast)", ok: (p) => p.state === "suruyor" }, { id: "sirada", label: "Sırada", tone: "var(--ty-ink-4)", ok: (p) => p.state === "sirada" }, { id: "riskli", label: "Gecikebilir", tone: "var(--fv-neg)", ok: (p) => p.finish.late > 0.5 }, { id: "bitti", label: "Bitti", tone: "var(--fv-pos)", ok: (p) => p.state === "bitti" }]
const team = (p) => p.team.filter((t) => t.ahead > 0 || p.state === "bitti").map((t) => ({ name: MEMBER.get(t.p).name, photo: MEMBER.get(t.p).photo }))

export function Projects() {
  const D = usePlan(), sift = useSift(), [look, setLook] = useLook("projeler", LOOKS), all = useProjects(D, sift), kind = KIND.find((k) => k.id === sift.durum), rows = useMemo(() => (kind ? all.filter(kind.ok) : all), [all, kind]), View = { liste: List, cizelge: Time, kartlar: Cards }[look]
  return (
    <Page name="Projeler" sub={`${num(rows.length)} proje`} flow={look !== "cizelge"} className={`pj-projeler is-${look}`} looks={LOOKS} look={look} onLook={setLook}
      acts={<Export file="Projeler" rows={rows} columns={[{ title: "Proje", key: "name", width: 26 }, { title: "Konu", key: "areaName", width: 18 }, { title: "Yürüten", value: (p) => MEMBER.get(p.lead).name, width: 20 }, { title: "Durum", value: (p) => healthOf(p)[1] }, { title: "İlerleme", value: (p) => p.progress, format: "0%" }, { title: "Başlangıç", value: (p) => dateAt(p.start), format: "dd.mm.yyyy" }, { title: "Planlanan bitiş", value: (p) => dateAt(p.end), format: "dd.mm.yyyy" }, { title: "Olası bitiş", value: (p) => dateAt(p.finish.p80), format: "dd.mm.yyyy" }, { title: "Geç kalma", value: (p) => p.finish.late, format: "0%" }, { title: "Tavan", value: (p) => p.budget.cap, format: "#,##0" }, { title: "Harcanan", value: (p) => Math.round(p.budget.spent), format: "#,##0" }, { title: "Beklenen", value: (p) => Math.round(p.budget.eac), format: "#,##0" }]} />}
      bar={<Bar sift={sift} find="Proje ya da kişi ara" hits={hitsOf(["proje"])} picks={[AREA_PICK]}><Pills label="Durum" value={sift.durum} onPick={(v) => sift.set({ durum: v })} items={KIND.map((k) => ({ ...k, n: all.filter(k.ok).length }))} /></Bar>}>
      {rows.length ? <View D={D} rows={rows} /> : <None onClear={sift.clear} />}
    </Page>
  )
}
/** Listede yalnız karar verdirenler; bütçe, tahmin ve kilometre taşları projenin sayfasında */
const List = ({ rows }) => { const phone = usePhone(); return <Card light="liste"><Table min={phone ? 1 : 46} rows={rows} label="Projeler" sortBy={["risk", -1]} onPick={(p) => openProject(p.id)} columns={[
  { key: "name", title: "Proje", width: "32%", get: (p) => p.name, render: (p) => <Proj p={p} s={38} link={false} /> },
  { key: "risk", title: "Durum", width: "14%", get: (p) => (p.state === "bitti" ? -1 : p.risk.v), render: (p) => <Health p={p} /> },
  { key: "iler", title: "İlerleme", width: "24%", tip: "Çentik: plana göre bugün olması gereken yer", get: (p) => p.progress, render: (p) => <Progress p={p} /> },
  { key: "soz", title: "Bitiş", width: "14%", get: (p) => p.end, render: (p) => <span className="pj-tarih">{when(p.end)}{!p.finish.done && p.finish.slip > 2 && <small data-t="kotu">{days(p.finish.slip)} olası</small>}</span> },
  { key: "ekip", title: "Ekip", width: "16%", get: (p) => team(p).length, render: (p) => <Faces people={team(p)} max={4} size={28} /> },
].filter((c) => !phone || ["name", "risk", "soz"].includes(c.key)).map((c) => (phone ? { ...c, width: { name: "49%", risk: "26%", soz: "25%" }[c.key] } : c))} /></Card> }

const SPAN = { ceyrek: [-28, 91], alti: [-42, 182], hepsi: [-182, LAST * 7] }
function Time({ rows }) {
  const [span, setSpan] = useState("alti"), [from, to] = SPAN[span], list = rows.filter((p) => p.end > from && p.start < to)
  return <Card light="cizelge" name="Zaman çizelgesi" side={<><Key items={[["Biten iş", "kutu", "var(--fv-bar)"], ["Olası gecikme", "kesik", "var(--fv-neg)"], ["Kilometre taşı", "nokta", "var(--ty-ink-3)"]]} /><Pills label="Aralık" value={span} onPick={(v) => v && setSpan(v)} items={[{ id: "ceyrek", label: "3 ay" }, { id: "alti", label: "6 ay" }, { id: "hepsi", label: "Tümü" }]} /></>}><Gantt rows={list} from={from} to={to} group drag boy="2.75rem" /><footer className="fv-foot"><span>Çubuğu sağa sola çek, proje hafta hafta kaysın</span><span>{num(list.length)} proje</span></footer></Card>
}
/** Nakış kartı: işlenen kısım biten iş */
const Cards = ({ rows }) => <div className="pj-kartlar" data-light="kartlar">{[...rows].sort((a, b) => b.risk.v - a.risk.v).map((p) => (
  <button key={p.id} type="button" className="pj-kart" data-light={`proje-${p.id}`} onClick={() => openProject(p.id)}>
    <Cloth id={p.id} v={p.progress} h={84} />
    <span className="pj-kart-ic">
      <span className="fw-satir"><b>{p.name}</b><Health p={p} /></span>
      <span className="fw-satir"><span>{p.finish.done ? `${when(p.end)} bitti` : `${when(p.end)} bitecek`}</span><Faces people={team(p)} max={3} size={26} /></span>
    </span>
  </button>))}</div>
