// Proje merceği: önce saçak (ne zaman biter), sonra bütçe, taşlar, ekip, işler ve bağlar.
import { useEffect, useMemo, useState } from "react"
import ArrowDown02Icon from "@hugeicons/core-free-icons/ArrowDown02Icon"
import ArrowUp02Icon from "@hugeicons/core-free-icons/ArrowUp02Icon"
import FlowConnectionIcon from "@hugeicons/core-free-icons/FlowConnectionIcon"
import Link01Icon from "@hugeicons/core-free-icons/Link01Icon"
import { Button, Face, Icon, Lens, Num, Why, go, money, pct } from "@tyro/ui"
import { MEMBER, PHASES, PROJECT, SKILLS, actions, openPerson, openProject, openStone, scene, usePlan, when } from "../state/index.js"
import { Burn } from "../motif/Burn.jsx"
import { Comb } from "../motif/Comb.jsx"
import { Pebbles } from "../motif/Pebbles.jsx"
import { Swatch } from "../motif/Swatch.jsx"
import "./Project.css"

const days = (n) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(Math.round(n))} gün`
export const Part = ({ title, side, children }) => <section className="pp-part"><header><h3>{title}</h3>{side}</header>{children}</section>

/** Risk üç kademe: kızaran tel sayısı. Yolunda bir gergin tel, dikkatte gevşeyen ikinci, risklide kopan üçüncü */
const RISK = { good: [1, "Yolunda"], warn: [2, "Dikkat"], bad: [3, "Riskli"] }
const TELS = ["M1 11.5H19", "M1 7C5 3.800 7.500 10.200 10.500 7S15.500 4.600 19 7", "M1 2.500H6.500C8.600 2.500 9 4.400 8.400 5.200M19 2.500H14.500C12.400 2.500 11.800 1.400 12.200.600"]
const Risk = ({ tone }) => { const [n, word] = RISK[tone]; return <span className="pp-risk" data-tone={tone}><svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true">{[0, 1, 2].map((i) => <path key={i} d={i < n ? TELS[i] : `M1 ${11.5 - i * 4.5}H19`} data-on={i < n || undefined} />)}</svg>{word}</span> }

/** Bitiş "Neden?": sözden olası bitişe hangi etki kaç gün ekliyor (istenince hesaplanır) */
function useWhy(D, p) {
  const [rows, set] = useState(null)
  useEffect(() => { set(null); if (p.finish.done) return undefined; const id = setTimeout(() => set(D.whyFinish(p.id)), 500); return () => clearTimeout(id) }, [D, p])
  return rows && [{ label: "Verilen söz", text: when(p.end) }, ...rows.map((r) => ({ label: r.label, v: r.days, text: days(r.days), op: r.days < 0 ? "−" : "+", tone: r.days > 0 ? "var(--ty-light)" : "var(--ty-good)" })), { label: "Olası bitiş", text: when(p.finish.p80), total: true }]
}
export default function Project({ id, onClose }) {
  const D = usePlan(), p = D.project(id), done = p.state === "bitti", b = p.budget, [look, setLook] = useState(null), why = useWhy(D, p), live = look ?? { d: p.finish.p80, late: p.finish.late }
  const parts = p.risk.parts.map((r) => ({ label: r.label, v: r.v, text: r.id === "ekip" ? `${r.text} kişi` : r.id === "kayma" ? `${r.text} kez` : pct(r.text), op: "+", tone: p.tone === "bad" ? "var(--ty-bad)" : p.tone === "warn" ? "var(--ty-warn)" : "var(--ty-ink-3)" }))
  const show = () => { scene.set((s) => ({ ...s, pr: id })); go("tezgah") }
  const tasks = useMemo(() => { const open = p.tasks.filter((t) => !t.done).slice(0, 4), last = p.tasks.filter((t) => t.done).slice(open.length ? -1 : -4); return [...last, ...open] }, [p])
  const date = <span className="ty-num ty-mid">{done ? when(p.end) : when(p.finish.p80)}</span>
  return (
    <Lens open id={id} title={p.name} sub={done ? MEMBER.get(p.lead).name : `${MEMBER.get(p.lead).name} · ${p.state === "sirada" ? "sırada" : PHASES[p.phase]}`} mark={<Swatch id={id} size={42} cell={1.7} />} onClose={onClose}
      actions={!done && <Why label="Risk nasıl oluştu?" align="end" rows={[...parts, { label: "Risk", text: pct(p.risk.v), total: true }]} source="Ağırlıklı toplam"><Risk tone={p.tone} /></Why>}
      foot={<>
        <Button icon={FlowConnectionIcon} onClick={show}>Tezgâhta göster</Button>
        <span className="ty-gap" />
        {!done && <><Button kind="ghost" icon={ArrowUp02Icon} tip="Bir hafta öne" disabled={!D.segsIn(id).every((x) => x.w > 0)} onClick={() => actions.shiftProject(id, -1)} /><Button kind="ghost" icon={ArrowDown02Icon} tip="Bir hafta sonraya" onClick={() => actions.shiftProject(id, 1)} /></>}
      </>}>
      <div className="pp-when">
        <div>{why && !look ? <Why rows={why} source="240 denemenin beşte dördü">{date}</Why> : date}<small>{done ? "bitti" : "olası bitiş"}</small></div>
        {!done && <div data-look={look ? "" : undefined}><Num className="ty-mid" v={live.late} kind="pct" still={!!look} /><small>geç kalma</small></div>}
        {!done && <div><Num className="ty-mid" v={p.progress} kind="pct" /><small>bitti</small></div>}
      </div>
      {!done && <Comb key={id} p={p} onLook={setLook} />}
      {p.gap && p.gap.ratio > 0.05 && <div className="pp-hint"><span>{SKILLS[p.gap.skill]} işinin {pct(p.gap.ratio)} kadarı sahipsiz</span>{p.gap.best > 0 && <Button kind="light" size="sm" onClick={() => actions.shiftProject(id, p.gap.best, "Kapasite bekleniyor")}>{p.gap.best} hafta kaydır</Button>}</div>}
      <Part title="Bütçe" side={<Why align="end" rows={[{ label: "Harcanan", v: b.spent, text: money(b.spent), tone: "var(--ty-ink)" }, { label: "Kalan iş", v: b.ahead, text: money(b.ahead), op: "+", tone: "var(--ty-light)" }, { label: "Beklenen", text: money(b.eac), total: true }]} source={`Tavan ${money(b.cap)}`}><b data-bad={b.bust || undefined}>{money(b.eac)}</b></Why>}><Burn b={b} /></Part>
      <Part title="Taşlar"><Pebbles key={id} p={p} stones={p.stones.map((t) => D.stone(t.id))} onPick={openStone} /></Part>
      <Part title="Ekip" side={<span>{p.crewNow.length ? `${p.crewNow.length} kişi çalışıyor` : `${p.team.length} kişi`}</span>}>
        <div className="pp-crew">{p.team.map((t) => { const m = MEMBER.get(t.p), hot = p.risk.parts.find((r) => r.id === "ekip")?.people?.includes(t.p); return <button key={t.p} type="button" data-off={t.ahead <= 0 || undefined} data-hot={hot || undefined} data-tip={`${m.name} · %${t.pct} · ${when(t.w0 * 7)} – ${when(t.w1 * 7 + 4)}${hot ? " · sıkışık" : ""}`} aria-label={m.name} onClick={() => openPerson(t.p)}><Face name={m.name} photo={m.photo} size={34} tip={false} /><i><u style={{ width: `${Math.max(12, (t.hours / p.team[0].hours) * 100)}%` }} /></i></button> })}</div>
      </Part>
      <Part title="İşler" side={<span>{p.tasksDone}/{p.tasks.length}</span>}>
        <div className="pp-tasks">{tasks.map((t) => <button key={t.id} type="button" role="checkbox" aria-checked={t.done} data-late={t.late || undefined} onClick={() => actions.toggleTask(t.id)}><i /><span>{t.name}</span><small>{when(t.d)}</small></button>)}</div>
      </Part>
      {p.before.length + p.after.length > 0 && (
        <Part title="Bağlar">
          <div className="pp-bonds">{[...p.before.map((x) => ({ ...x, dir: "Önce" })), ...p.after.map((x) => ({ ...x, dir: "Sonra" }))].map((x) => <button key={`${x.from}${x.to}`} type="button" onClick={() => openProject(x.pr)} data-tip={`${D.stone(x.from).name} → ${D.stone(x.to).name}`}><small>{x.dir}</small><Swatch id={x.pr} size={26} cell={1.4} /><span>{PROJECT.get(x.pr).name}</span><b data-bad={x.room < 0 || undefined}><Icon of={Link01Icon} size={13} />{days(x.room).replace("+", "")}</b></button>)}</div>
        </Part>
      )}
    </Lens>
  )
}
