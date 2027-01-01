// Taşlar: kilometre taşları zaman nehrinde. Oluk = kayma, zerreler = olası günler, ip = bağ. pick: adresteki taş ya da null
import { useMemo, useState } from "react"
import Link02Icon from "@hugeicons/core-free-icons/Link02Icon"
import { Button, Dock, Empty, Hero, Num, Segmented, Stage, createStore, usePhone } from "@tyro/ui"
import { SOON, TODAY_D, actions, closeLens, openStone, usePlan, when } from "../state/index.js"
import { River } from "./Milestones.river.jsx"
import { StoneLens } from "./Milestones.lens.jsx"
import "./Milestones.css"

/** Büyük rakamın sol üstteki yeri: bayraklar oraya girmez */
const HERO = [256, 146]
const RANGE = { uc: [-5, 14], alti: [-8, 26], tum: [-26, 40] }
/** show: hepsi | risk (büyük rakamın saydığı taşlar) | kaydi (sözü bir kez bile ileri atılanlar) */
const look = createStore({ range: "alti", bonds: true, show: "hepsi" }, { key: "tyroproject.nehir.v2" })
const set = (x) => look.set((s) => ({ ...s, ...x }))
const SHOW = { risk: [(D) => D.atRisk(), "Kayabilecek taş yok"], kaydi: [(D) => D.stones().filter((t) => !t.done && t.slips > 0), "Kayan taş yok"] }

export default function Milestones({ pick }) {
  const D = usePlan(), phone = usePhone(), { range, bonds, show } = look.use()
  const [span, setSpan] = useState(RANGE[range] ?? RANGE.alti), [if_, setIf] = useState(null), [past, setPast] = useState(null)
  const go = (r) => { set({ range: r }); setSpan(RANGE[r]) }
  const E = if_ ?? D, next = E.stones().find((t) => !t.done)
  const shown = useMemo(() => (SHOW[show] ? new Set(SHOW[show][0](D).map((t) => t.id)) : null), [D, show])
  const slips = past == null ? 0 : D.slipLog().filter((x) => x.at <= past).length
  const drop = (id, d, n) => actions.moveStone(id, d, "Elle taşındı", { say: `${D.stone(id).name}: ${when(d)}${n > 0 ? `, ${n} taş itildi` : ""}` })
  return (
    <Stage className="pz-stage" style={phone ? { height: `${(span[1] - span[0]) * 31}px` } : undefined}>
      <River D={D} span={span} flip={phone} only={shown} bonds={bonds} pick={pick} right={pick && !phone ? 420 : 0} labels={phone ? 7 : 5} clear={HERO} onPick={openStone} onMove={drop} onHold={setIf} onSpan={setSpan} onPast={setPast} />
      <Hero sub={past != null ? <span>{when(past)}</span> : next && <span>{SOON} günde, sıradaki {when(next.d)}</span>}>
        <button type="button" className="pz-hero" aria-pressed={show === "risk"} data-tip={show === "risk" ? "Bütün taşlar" : "Kayabilecekler"} onClick={() => set({ show: show === "risk" ? "hepsi" : "risk" })}>
          {past != null ? <Num className="ty-big" v={slips} unit="kayma" still /> : <Num className="ty-big" v={E.atRisk().length} unit="taş kayabilir" />}
        </button>
      </Hero>
      {shown && !shown.size && <div className="pz-none"><Empty mood="happy" action={<Button onClick={() => set({ show: "hepsi" })}>Bütün taşlar</Button>}>{SHOW[show][1]}</Empty></div>}
      <Dock>
        <Segmented size="sm" label="Zaman" value={range} onChange={go} options={[{ id: "uc", label: "3 ay" }, { id: "alti", label: "6 ay" }, { id: "tum", label: "Tümü" }]} />
        <hr />
        <Segmented size="sm" label="Taşlar" value={show} onChange={(v) => set({ show: v })} options={[{ id: "hepsi", label: "Hepsi" }, { id: "risk", label: "Kayabilir" }, { id: "kaydi", label: "Kaydı" }]} />
        <hr />
        <Button kind="ghost" icon={Link02Icon} tip="Bağlar" aria-pressed={bonds} onClick={() => set({ bonds: !bonds })} />
        {!phone && (span[0] > TODAY_D / 7 || span[1] < 1) && <Button kind="ghost" size="sm" onClick={() => go(range)}>Bugün</Button>}
      </Dock>
      {pick && <StoneLens id={pick} onClose={closeLens} />}
    </Stage>
  )
}
