// Görevin ayrıntısı: her sayfada sağdan açılır (?gorev=). Adımı, kişisi, günü, projedeki yeri, kontrol listesi, notu ve TYRO'nun önerisi; her değişiklik geri alınır.
import { useState } from "react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Delete02Icon from "@hugeicons/core-free-icons/Delete02Icon"
import { Button, Input, Lens, Orb, iso, num, parseIso, pct } from "@tyro/ui"
import { MEMBER, PHASES, TEAM, TODAY, TODAY_D, actions, dOf, dateAt, openPerson, openProject, openStone, openTask, usePlan, weekOfD, when, yarn } from "@/state/index.js"
import { Fill, STEPS, StepTag, StoneTag, Swatch, Who } from "@/look/parts.jsx"
import { Menu } from "@tyro/ui"
import "./pages.css"

const CHECK = [
  ["Kimlerle görüşüleceğini belirle", "Notları topla", "Bulguları ekiple paylaş"],
  ["İlk taslağı çiz", "Geri bildirim al", "Son hâlini onaylat"],
  ["İlk sürümü hazırla", "Kendi denemeni yap", "Kontrole gönder"],
  ["Deneme planını yaz", "Hataları listele", "Düzelenleri yeniden dene"],
  ["Tarihi ve katılımcıları netleştir", "Duyuruyu gönder", "Geri bildirimi topla"],
]
/** TYRO'nun tek önerisi: en önemli olan önce */
function adviceOf(D, t, checks, stone) {
  const w = Math.max(0, weekOfD(t.d)), c = t.p && D.cell(t.p, w), first = MEMBER.get(t.p)?.first
  if (t.done) return null
  if (checks.every(Boolean)) return { text: "Kontrol listesi tamam.", label: "Görevi bitir", run: () => actions.editTasks([t.id], { step: "bitti" }) }
  if (c?.v > 1.02) {
    const seg = c.segs.find((x) => x.pr === t.pr) ?? c.segs[0], free = D.whoIsFree({ skill: seg?.skill ?? null, a: w, b: w, min: 15, except: [t.p] })[0]
    return { text: `${first} o hafta ${pct(c.v)} dolu.${free ? ` ${MEMBER.get(free.p).first} için ${pct(free.room / 100)} yer var.` : ""}`, ...(free ? { label: `${MEMBER.get(free.p).first} devralsın`, run: () => actions.editTasks([t.id], { p: free.p }) } : { label: `${first} ne yapıyor?`, run: () => openPerson(t.p) }) }
  }
  if (t.late) return { text: `Son günü ${num(TODAY_D - t.d)} gün önce geçti. ${first ? `${first} bu hafta ${pct(D.cell(t.p, 0).v)} dolu.` : ""}`, label: "1 hafta ertele", run: () => actions.editTasks([t.id], { by: 7 }) }
  if (stone && !stone.done && stone.late > 0.5) return { text: `“${stone.name}” ${pct(stone.late)} olasılıkla gecikecek. Bu görev onu bekletiyor.`, label: "Nedenine bak", run: () => openStone(stone.id) }
  return null
}
export function TaskLens({ id, onClose }) {
  const D = usePlan(), t = D.tasks().find((x) => x.id === id), [draft, setDraft] = useState(null)
  if (!t) return null
  const p = D.project(t.pr), stone = D.stones().find((x) => x.pr === t.pr && x.k === t.k), mates = p.tasks.filter((x) => x.k === t.k && x.id !== t.id), checks = D.taskChecks(t), ready = checks.filter(Boolean).length, tip = adviceOf(D, t, checks, stone), note = D.s.note?.[t.id] ?? "", load = t.p ? D.cell(t.p, Math.max(0, weekOfD(t.d))).v : 0
  const day = (d) => d > TODAY_D - 1 && d !== t.d && actions.editTasks([t.id], { d })
  return (
    <Lens open id={id} onClose={onClose} width="25rem" title={t.name} sub={`${p.name}, ${PHASES[t.k].toLocaleLowerCase("tr")} aşaması`} mark={<Swatch id={t.pr} size={44} />}
      foot={<><Button kind="ghost" icon={Delete02Icon} tip="Görevi sil" aria-label="Görevi sil" onClick={() => { onClose(); actions.dropTasks([t.id]) }} /><span style={{ flex: 1 }} /><Button onClick={() => openProject(t.pr)}>Projeyi aç</Button><Button kind="ink" onClick={() => actions.editTasks([t.id], { step: t.done ? "suruyor" : "bitti" })}>{t.done ? "Yeniden aç" : "Bitir"}</Button></>}>
      <div className="pj-basamak" role="radiogroup" aria-label="Adım">{STEPS.map((s, i) => { const at = STEPS.findIndex((x) => x.id === t.step); return <button key={s.id} type="button" role="radio" aria-checked={i === at} data-gec={i < at || undefined} style={{ "--tone": s.tone }} onClick={() => i !== at && actions.editTasks([t.id], { step: s.id })}><i />{s.label}</button> })}</div>

      {tip && <div className="pj-oneri"><Orb size={34} /><p>{tip.text}</p><Button size="sm" kind="light" onClick={tip.run}>{tip.label}</Button></div>}

      <dl className="pj-bilgi">
        <div><dt>Kişi</dt><dd><Who id={t.p} s={34} sub={t.p ? `o hafta ${pct(load)} dolu` : undefined} /><Menu label="Devret" items={TEAM.map((m) => ({ id: m.id, label: m.name, hint: m.role, on: m.id === t.p, run: () => actions.editTasks([t.id], { p: m.id }) }))}><Button size="sm">Devret</Button></Menu></dd></div>
        <div><dt>Son gün</dt><dd><span className="pj-gunsec"><Button size="sm" kind="ghost" icon={ArrowLeft01Icon} tip="Bir hafta öne" aria-label="Bir hafta öne" disabled={t.d - 7 < TODAY_D} onClick={() => day(t.d - 7)} /><Input type="date" value={iso(dateAt(t.d))} min={iso(TODAY)} onChange={(v) => v && day(dOf(parseIso(v)))} /><Button size="sm" kind="ghost" icon={ArrowRight01Icon} tip="Bir hafta sonraya" aria-label="Bir hafta sonraya" onClick={() => day(Math.max(t.d, TODAY_D) + 7)} /></span>{t.late ? <em data-t="kotu">{num(TODAY_D - t.d)} gün geçti</em> : !t.done && <em>{t.d === TODAY_D ? "bugün" : `${num(t.d - TODAY_D)} gün var`}</em>}</dd></div>
      </dl>

      <section className="pj-kisim"><h4>Projedeki yeri</h4><Phases p={p} t={t} />
        {stone && <button type="button" className="pj-bagli" onClick={() => openStone(stone.id)}><i className="pj-tas" /><span className="pj-iki"><b>{stone.name}</b><small>Bu aşamanın kilometre taşı, {when(stone.d)}</small></span><StoneTag t={stone} /></button>}</section>

      <section className="pj-kisim"><h4>Kontrol listesi<small>{num(ready)}/{num(checks.length)}</small></h4><Fill v={ready / checks.length} tone={yarn(t.pr)} /><ul className="pj-kontrol">{CHECK[t.k].map((name, i) => <li key={i}><label data-bitti={checks[i] || undefined}><input type="checkbox" className="fw-kutucuk" checked={checks[i]} onChange={() => actions.checkTask(t.id, i)} />{name}</label></li>)}</ul></section>

      <section className="pj-kisim"><h4>Not</h4><textarea className="pj-notyaz" rows={draft == null && !note ? 1 : 3} placeholder="Ekibin bilmesi gereken bir şey var mı?" value={draft ?? note} onChange={(e) => setDraft(e.target.value)} onBlur={() => { if (draft != null && draft.trim() !== note) actions.noteTask(t.id, draft.trim()); setDraft(null) }} /></section>

      {mates.length > 0 && <section className="pj-kisim"><h4>Aynı aşamadaki görevler<small>{num(mates.filter((x) => x.done).length)}/{num(mates.length)} bitti</small></h4><ul className="pj-esler">{mates.slice(0, 5).map((x) => <li key={x.id}><button type="button" onClick={() => openTask(x.id)}><span className="pj-iki"><b data-bitti={x.done || undefined}>{x.name}</b><small>{x.who}, {when(x.d)}</small></span><StepTag t={x} /></button></li>)}</ul></section>}
    </Lens>
  )
}
/** Projenin beş aşaması; görevin durduğu yer ve bugün */
function Phases({ p, t }) {
  const list = [...p.stones].sort((a, b) => a.k - b.k), span = Math.max(1, p.end - p.start), x = (d) => `${Math.max(0, Math.min(100, ((d - p.start) / span) * 100))}%`
  return <div className="pj-asamalar" style={{ "--yarn": yarn(p.id) }}>
    <div className="pj-asama-yol">{list.map((s, i) => { const a = i ? list[i - 1].d : p.start; return <i key={s.id} data-on={s.k === t.k || undefined} data-gec={s.done || undefined} style={{ flexGrow: Math.max(1, s.d - a) }} data-tip={`${PHASES[s.k]}, ${when(s.d)} gününe kadar`} /> })}{TODAY_D > p.start && TODAY_D < p.end && <s style={{ left: x(TODAY_D) }} data-tip="Bugün" />}<u style={{ left: x(t.d) }} data-tip={`Bu görev, ${when(t.d)}`} /></div>
    <p><span>{when(p.start)}</span><b>{PHASES[t.k]}</b><span>{when(p.end)}</span></p>
  </div>
}
