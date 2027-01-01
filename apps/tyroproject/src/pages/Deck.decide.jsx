// Kararlar: küre her karara bir çizgi uzatır. Uygulanınca çizgi durulur, satır onaylanır; her biri ayrı ayrı geri alınır.
import { useMemo } from "react"
import { Button, Face, createStore } from "@tyro/ui"
import { MEMBER, actions, openPerson, openProject, plan, signals } from "../state/index.js"
import { Swatch } from "../motif/Swatch.jsx"

/** Bu oturumda gösterilen kararlar: uygulanan karar listeden düşmez, çözülmüş hâliyle kalır */
const desk = createStore({ list: [], undo: {} })
export function useDecisions() {
  const s = plan.use(), { list, undo } = desk.use(), fresh = signals(s).filter((x) => x.fix)
  return useMemo(() => {
    const kept = list.filter((x) => undo[x.id] && !fresh.some((f) => f.id === x.id)), on = new Set(kept.map((x) => x.id)) // ⌘Z ya da sıfırlama sorunu geri getirdiyse karar yeniden bekler
    const all = [...kept, ...fresh.filter((x) => !kept.some((k) => k.id === x.id))]
    const order = ["sikisan", "kopan", "kapasite", "kayan"]
    return { all: all.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)).slice(0, 5), undo: Object.fromEntries(Object.entries(undo).filter(([id]) => on.has(id))), waiting: all.filter((x) => !on.has(x.id)).length }
  }, [s, list, undo]) // eslint-disable-line
}
export const applyOne = (x) => { const back = actions.applyFix(x.fix); if (back) desk.set((d) => ({ list: [...d.list.filter((y) => y.id !== x.id), x], undo: { ...d.undo, [x.id]: back } })) }
export const revertOne = (x) => { desk.get().undo[x.id]?.(); desk.set((d) => ({ list: d.list.filter((y) => y.id !== x.id), undo: { ...d.undo, [x.id]: undefined } })) }

const KIND = { sikisan: "Ekip", kopan: "İzin", kapasite: "Kapasite", kayan: "Takvim" }
export function Decisions({ w, h, still }) {
  const { all, undo, waiting } = useDecisions(), phone = w < 620, big = phone ? 84 : Math.min(190, w * 0.15), n = all.length
  return (
    <div className="pz-govde pz-karar">
      <div className="pz-kure"><i data-kure={big} style={{ left: "50%", top: "50%" }} /></div>
      {!phone && <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{all.map((x, i) => { const y = ((i + 0.5) / n) * 100; return <path key={x.id} data-bitti={undo[x.id] ? "" : undefined} d={`M0 50C50 50 50 ${y} 100 ${y}`} vectorEffect="non-scaling-stroke" /> })}</svg>}
      <ul>{all.map((x) => { const m = x.p && MEMBER.get(x.p); return <li key={x.id} data-bitti={undo[x.id] ? "" : undefined}>
        <button type="button" className="pz-konu" onClick={() => (x.p ? openPerson(x.p) : openProject(x.pr))} data-tip={x.text}>{m ? <Face name={m.name} photo={m.photo} size={phone ? 40 : 56} tip={false} /> : <Swatch id={x.pr} size={phone ? 40 : 56} />}<span><small>{KIND[x.kind]}</small><b>{x.brief[0]}</b><span>{undo[x.id] ? x.fix.done : x.brief[1]}</span></span></button>
        {still ? <strong>{undo[x.id] ? "Uygulandı" : x.fix.label}</strong> : undo[x.id] ? <Button kind="ghost" onClick={() => revertOne(x)}>Geri al</Button> : <Button kind="light" onClick={() => applyOne(x)}>{x.fix.label}</Button>}
      </li> })}</ul>
      {!still && waiting > 1 && <div className="pz-hepsi"><Button kind="ink" onClick={() => { for (const x of all) if (!undo[x.id]) applyOne(x) }}>Hepsini uygula</Button></div>}
    </div>
  )
}
