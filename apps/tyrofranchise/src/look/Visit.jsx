// Ziyaret planla: kişi, gün, tür. Önerilen gün ve kişi hazır gelir, tek dokunuş yeter.
import { useMemo, useRef, useState } from "react"
import CalendarAdd01Icon from "@hugeicons/core-free-icons/CalendarAdd01Icon"
import { addDays, Button, day, Face, month, Pop, Segmented, toast, today, weekday } from "@tyro/ui"
import { isWorkday } from "@tyro/world/calendar.js"
import { person } from "@tyro/world"
import { allDealers, planVisit, VISIT_KINDS } from "@/state/index.js"

export function VisitButton({ d, kind = "ink", size }) {
  const ref = useRef(null), [open, set] = useState(false), [who, setWho] = useState(d.rep), [type, setType] = useState(d.mood === "sonuyor" ? "Kurtarma" : "Olağan"), [when, setWhen] = useState(1)
  const days = useMemo(() => { const out = []; for (let k = 1; out.length < 10; k++) { const x = addDays(today(), k); if (isWorkday(x)) out.push(x) } return out }, []), reps = useMemo(() => [...new Set(allDealers().map((x) => x.rep))].map(person), [])
  const save = () => { const undo = planVisit(d.id, { when: days[when], who, kind: type }); set(false); toast(`${person(who).name.split(" ")[0]}, ${d.name}: ${day(days[when])}`, { undo }) }
  return (
    <>
      <span ref={ref} style={{ display: "inline-flex" }}><Button kind={kind} size={size} icon={CalendarAdd01Icon} aria-haspopup="dialog" aria-expanded={open} onClick={() => set((v) => !v)}>Ziyaret planla</Button></span>
      <Pop anchor={ref} open={open} onClose={() => set(false)} align="end" pad label="Ziyaret planla">
        <div className="fr-plan">
          <div className="fr-plan-kim" role="radiogroup" aria-label="Kim gidecek">{reps.map((p) => <button key={p.id} type="button" role="radio" aria-checked={who === p.id} data-tip={p.name} aria-label={p.name} onClick={() => setWho(p.id)}><Face name={p.name} photo={p.photo} size={34} tip={false} /></button>)}</div>
          <Segmented size="sm" label="Tür" options={VISIT_KINDS} value={type} onChange={setType} />
          <div className="fr-plan-gun" role="radiogroup" aria-label="Gün">{days.map((x, i) => <button key={+x} type="button" role="radio" aria-checked={when === i} onClick={() => setWhen(i)} onDoubleClick={save}><small>{weekday(x)}</small><b>{x.getDate()}</b><small>{(i === 0 || x.getDate() < days[i - 1].getDate()) && month(x)}</small></button>)}</div>
          <Button kind="ink" onClick={save}>Planla</Button>
        </div>
      </Pop>
    </>
  )
}
