// Project ekranlarının ortak parçaları: görünüm, süzgeç, proje ve kişi hücreleri, durum sözcükleri. İskelet kitten gelir (@tyro/ui/look.jsx, work.jsx).
import { useMemo } from "react"
import { Face, go, month, num, pct } from "@tyro/ui"
import { finder } from "@tyro/ui/lib/route.js"
import { lookOf, State } from "@tyro/ui/look.jsx"
import { AREAS, MEMBER, PHASES, PORTFOLIO, PROJECT, SKILLS, TEAM, now, openPerson, openProject, openStone, view, when, yarn } from "@/state/index.js"
import { Swatch } from "@/motif/Swatch.jsx"
import "./look.css"

export { Detail, More, Pills, SiftBar as Bar, Bar as Fill, Trend, Columns, Bridge, Strip, Lanes, Check, Only, PickBar, pickColumn, usePicks } from "@tyro/ui/work.jsx"
export { axis, bend, Big, Card, Export, Goal, Key, marks, None, Page, Rows, State, Table, Up } from "@tyro/ui/look.jsx"
export { finder, Swatch }
export const useLook = lookOf(view, "genel")
export const signed = (f) => (v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${f(Math.abs(v))}`
export const days = (n) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${num(Math.abs(Math.round(n)))} gün`

// ── Durum sözcükleri: renk, biçim ve sözcük birlikte ──
const HEALTH = { good: ["iyi", "Yolunda"], warn: ["uyari", "Dikkat"], bad: ["kotu", "Riskli"] }
export const healthOf = (p) => (p.state === "bitti" ? ["", "Bitti"] : p.state === "sirada" && p.tone === "good" ? ["yeni", "Sırada"] : HEALTH[p.tone])
export const Health = ({ p }) => { const [t, w] = healthOf(p); return <State t={t} tip={p.state === "bitti" ? undefined : `Risk ${pct(p.risk.v)}`}>{w}</State> }
export const STEPS = [{ id: "yapilacak", label: "Yapılacak", tone: "var(--ty-ink-4)" }, { id: "suruyor", label: "Sürüyor", tone: "var(--fv-cast)" }, { id: "kontrol", label: "Kontrolde", tone: "var(--fv-warn)" }, { id: "bitti", label: "Bitti", tone: "var(--fv-pos)" }]
export const StepTag = ({ t }) => <State t={t.late ? "kotu" : { yapilacak: "yeni", suruyor: "surer", kontrol: "uyari", bitti: "iyi" }[t.step]}>{t.late ? "Gecikti" : STEPS.find((x) => x.id === t.step).label}</State>
export const StoneTag = ({ t }) => <State t={t.done ? "" : t.late > 0.5 ? "kotu" : t.late > 0.3 || t.slips > 1 ? "uyari" : "iyi"} tip={t.done ? undefined : `Kayma olasılığı ${pct(t.late)}`}>{t.done ? "Geçildi" : t.late > 0.5 ? "Kayabilir" : t.late > 0.3 || t.slips > 1 ? "Dikkat" : "Yolunda"}</State>

// ── Ad hücreleri ──
/** Proje: kilim parçası, ad, alt satır */
export const Proj = ({ p, s = 32, sub, link = true }) => { const inner = <><Swatch id={p.id} size={s} cell={s / 20} /><span><b>{p.name}</b><small>{sub ?? p.areaName}</small></span></>; return link ? <button type="button" className="fw-kim" onClick={(e) => { e.stopPropagation(); openProject(p.id) }}>{inner}</button> : <span className="fw-kim">{inner}</span> }
/** Proje adı, rengiyle; dar yerlerde */
export const Dot = ({ pr, link = true }) => { const inner = <><i className="pj-benek" style={{ "--yarn": yarn(pr) }} /><span>{PROJECT.get(pr).name}</span></>; return link ? <button type="button" className="pj-ad" onClick={(e) => { e.stopPropagation(); openProject(pr) }}>{inner}</button> : <span className="pj-ad">{inner}</span> }
export const Who = ({ id, s = 32, sub, link = true }) => { const t = MEMBER.get(id), inner = t ? <><Face name={t.name} photo={t.photo} size={s} tip={false} /><span><b>{t.name}</b>{sub !== false && <small>{sub ?? t.role}</small>}</span></> : <span><b>Sahipsiz</b></span>; return link && t ? <button type="button" className="fw-kim" onClick={(e) => { e.stopPropagation(); openPerson(id) }}>{inner}</button> : <span className="fw-kim">{inner}</span> }
/** İlerleme çubuğu; çentik: planın bugün olmasını istediği yer */
export const Progress = ({ p, tone }) => <span className="pj-iler" style={{ "--yarn": tone ?? yarn(p.id) }} data-tip={p.finish.done ? "Bitti" : `Biten iş ${pct(p.progress)}, plana göre ${pct(p.planned)} olmalıydı`}><i><u style={{ width: pct(p.progress).replace("%", "") + "%" }} />{!p.finish.done && p.planned > 0.02 && <s style={{ left: `${p.planned * 100}%` }} />}</i><b>{pct(p.progress)}</b></span>

// ── Doluluk renkleri: yoğunlaştıkça koyulaşır, payını aşınca kırmızı ──
export const heat = (v) => (v > 1.2 ? "var(--pj-over)" : v > 1.02 ? "var(--pj-over-2)" : `var(--pj-y${v < 0.08 ? 0 : v < 0.4 ? 1 : v < 0.65 ? 2 : v < 0.88 ? 3 : 4})`)
export const Weeks = ({ v, n = 12, h }) => <span className="pj-hafta">{Array.from({ length: n }, (_, i) => <i key={i} style={{ "--r": heat(v[i]), height: h }} data-tip={`${when(i * 7)} haftası: ${pct(v[i])} dolu`} />)}</span>

// ── Arama ve süzgeç ──
/** Her yerden bulunur: proje, kişi, taş, görev */
export const hitsOf = (kinds = ["proje", "kisi", "tas", "gorev"]) => (t) => {
  const ok = finder(t), D = now(), out = []
  if (kinds.includes("proje")) out.push(...PORTFOLIO.filter((p) => ok(p.name, p.areaName)).slice(0, 4).map((p) => ({ id: p.id, label: p.name, kind: "proje", mark: <Swatch id={p.id} size={24} cell={1.3} />, run: () => openProject(p.id) })))
  if (kinds.includes("kisi")) out.push(...TEAM.filter((m) => ok(m.name, m.role)).slice(0, 4).map((m) => ({ id: m.id, label: m.name, kind: m.role, mark: <Face name={m.name} photo={m.photo} size={24} tip={false} />, run: () => openPerson(m.id) })))
  if (kinds.includes("tas")) out.push(...D.stones().filter((x) => ok(x.name)).slice(0, 3).map((x) => ({ id: x.id, label: x.name, kind: `taş, ${when(x.d)}`, mark: <i className="pj-benek" style={{ "--yarn": yarn(x.pr) }} />, run: () => openStone(x.id) })))
  if (kinds.includes("gorev")) out.push(...D.tasks().filter((x) => !x.done && ok(x.name)).slice(0, 3).map((x) => ({ id: x.id, label: x.name, kind: `görev, ${when(x.d)}`, mark: <i className="pj-benek" style={{ "--yarn": yarn(x.pr) }} />, run: () => go("gorevler", { gorunum: "liste", q: x.name }) })))
  return out.slice(0, 9)
}
export const AREA_PICK = { key: "konu", label: "Konu", all: "Bütün konular", options: AREAS.map((a) => ({ id: a.id, label: a.name })) }
export const PROJECT_PICK = { key: "proje", label: "Proje", all: "Bütün projeler", options: PORTFOLIO.map((p) => ({ id: p.id, label: p.name, hint: p.areaName })) }
export const PERSON_PICK = { key: "kisi", label: "Kişi", all: "Herkes", options: [...TEAM].sort((a, b) => a.name.localeCompare(b.name, "tr")).map((p) => ({ id: p.id, label: p.name, hint: p.role })) }
export const SKILL_PICK = { key: "beceri", label: "Beceri", all: "Bütün beceriler", options: Object.entries(SKILLS).map(([id, label]) => ({ id, label })).sort((a, b) => a.label.localeCompare(b.label, "tr")) }
export const PHASE_PICK = { key: "asama", label: "Aşama", all: "Bütün aşamalar", options: PHASES.map((label, i) => ({ id: String(i), label })) }
export const UNIT_PICK = { key: "birim", label: "Birim", all: "Bütün birimler", options: [...new Set(TEAM.map((t) => t.unit))].map((id) => ({ id, label: id })) }
/** Konu, durum ve ada göre projeler */
export const useProjects = (D, sift, extra = () => true) => useMemo(() => { const ok = finder(sift.q); return D.projects().filter((p) => (!sift.konu || p.area === sift.konu) && (!sift.proje || p.id === sift.proje) && ok(p.name, p.areaName, MEMBER.get(p.lead).name, MEMBER.get(p.owner).name) && extra(p)) }, [D, sift.q, sift.konu, sift.proje, extra])
export const monthOf = (d) => month(d)
