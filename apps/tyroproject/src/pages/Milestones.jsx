// Taşlar: kilometre taşları zaman nehrinde. Oluk = kayma, zerreler = olası günler, ip = bağ. pick: adresteki taş ya da null
import { useMemo, useState } from "react"
import Link02Icon from "@hugeicons/core-free-icons/Link02Icon"
import { Button, Dock, Empty, Hero, Num, Segmented, Stage, createStore, usePhone } from "@tyro/ui"
import { TODAY_D, actions, closeLens, openStone, usePlan, when } from "../state/index.js"
import { River } from "./Milestones.river.jsx"
import { StoneLens } from "./Milestones.lens.jsx"
import "./Milestones.css"

const RANGE = { uc: [-5, 14], alti: [-8, 26], tum: [-26, 40] }
const look = createStore({ range: "alti", bonds: true, only: false }, { key: "tyroproject.nehir.v1" })
const set = (x) => look.set((s) => ({ ...s, ...x }))

/** Yakında kayabilecek taş: önündeki 30 günde, yetişmeme olasılığı yarıdan çok */
const atRisk = (t) => t.tone === "bad" && t.d <= TODAY_D + 30

export default function Milestones({ pick }) {
  const D = usePlan(), phone = usePhone(), { range, bonds, only } = look.use()
  const [span, setSpan] = useState(RANGE[range] ?? RANGE.alti), [if_, setIf] = useState(null), [past, setPast] = useState(null)
  const go = (r) => { set({ range: r }); setSpan(RANGE[r]) }
  const E = if_ ?? D, open = E.stones().filter((t) => !t.done), risky = open.filter(atRisk), next = open[0]
  const shown = useMemo(() => (only ? new Set(D.stones().filter((t) => !t.done && (t.slips || atRisk(t))).map((t) => t.id)) : null), [D, only])
  const slips = past == null ? 0 : D.slipLog().filter((x) => x.at <= past).length
  const drop = (id, d, n) => actions.moveStone(id, d, "Elle taşındı", { say: `${D.stone(id).name}: ${when(d)}${n > 0 ? `, ${n} taş itildi` : ""}` })
  return (
    <Stage className="pz-stage" style={phone ? { height: `${(span[1] - span[0]) * 31}px` } : undefined}>
      <River D={D} span={span} flip={phone} only={shown} bonds={bonds} pick={pick} right={pick && !phone ? 420 : 0} labels={phone ? 7 : 5} onPick={openStone} onMove={drop} onHold={setIf} onSpan={setSpan} onPast={setPast} />
      <Hero sub={past != null ? <span>{when(past)}</span> : next && <span>30 günde, sıradaki {when(next.d)}</span>}>
        <button type="button" className="pz-hero" aria-pressed={only} data-tip={only ? "Bütün taşlar" : "Yalnız kayanlar"} onClick={() => set({ only: !only })}>
          {past != null ? <Num className="ty-big" v={slips} unit="kayma" still /> : <Num className="ty-big" v={risky.length} unit="taş kayabilir" />}
        </button>
      </Hero>
      {only && !shown.size && <div className="pz-none"><Empty mood="happy" action={<Button onClick={() => set({ only: false })}>Bütün taşlar</Button>}>Kayan taş yok</Empty></div>}
      <Dock>
        <Segmented size="sm" label="Zaman" value={range} onChange={go} options={[{ id: "uc", label: "3 ay" }, { id: "alti", label: "6 ay" }, { id: "tum", label: "Tümü" }]} />
        <hr />
        <Segmented size="sm" label="Taşlar" value={only ? "kayan" : "hepsi"} onChange={(v) => set({ only: v === "kayan" })} options={[{ id: "hepsi", label: "Hepsi" }, { id: "kayan", label: "Kayanlar" }]} />
        <hr />
        <Button kind="ghost" icon={Link02Icon} tip="Bağlar" aria-pressed={bonds} onClick={() => set({ bonds: !bonds })} />
        {!phone && (span[0] > TODAY_D / 7 || span[1] < 1) && <Button kind="ghost" size="sm" onClick={() => go(range)}>Bugün</Button>}
      </Dock>
      {pick && <StoneLens id={pick} onClose={closeLens} />}
    </Stage>
  )
}
