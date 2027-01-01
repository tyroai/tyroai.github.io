// Akış: bütün filo tek denizde, para alev olarak. Çizim watch/, günler şeridi strip/ içinde; kumandası altında.
import { useMemo } from "react"
import HelpIcon from "@hugeicons/core-free-icons/HelpCircleIcon"
import { Button, Dock, Hero, Segmented, Slider, Stage } from "@tyro/ui"
import { totals, useWatch, WatchProvider } from "../state/model.js"
import { moment, view } from "../state/view.js"
import { flowTour } from "../state/tour.jsx"
import { useShine } from "../state/shine.js"
import { fmtDay, fmtTime, HOUR } from "../state/time.js"
import { tx } from "../state/words.js"
import { Watch } from "../watch/Watch.jsx"
import { Risk } from "../lens/Risk.jsx"
import { Days } from "../strip/Days.jsx"

export function Flow({ rows, open, on }) {
  const w = useWatch(), part = useMemo(() => { if (rows.length === w.ships.length) return w; const ids = new Set(rows.map((s) => s.id)); return { ...w, ships: rows, needs: w.needs.filter((n) => ids.has(n.ship)), money: totals(rows) } }, [w, rows])
  return (
    <WatchProvider value={part}><div className="td-akis">
      <Stage height="auto" className="th-stage" data-light="watch-stage">
        <Hero sub={<span>{tx("riskte", "at risk")}</span>}><span data-light="watch-hero"><Risk onOpen={open} /></span></Hero>
        <Watch open={on} onOpen={open} />
        <Controls />
      </Stage>
      <Days onOpen={open} />
    </div></WatchProvider>
  )
}
function Controls() {
  const w = useWatch(), v = view.use(), at = moment.use((m) => m.at), [light] = useShine()
  return (
    <Dock label={tx("Sahne", "Watch controls")}>
      <Segmented size="sm" label={tx("Pencere", "Window")} options={[6, 14].map((id) => ({ id, label: tx(`${id} hafta`, `${id} weeks`) }))} value={v.weeks} onChange={(weeks) => view.set({ weeks })} />
      <hr />
      <Segmented size="sm" label={tx("Dizilim", "Order")} options={[{ id: "vessel", label: tx("Gemi", "Vessel") }, { id: "port", label: tx("Liman", "Port") }]} value={v.group} onChange={(group) => view.set({ group })} />
      <hr />
      <Button kind="ghost" size="sm" aria-pressed={v.risk} onClick={() => view.set({ risk: !v.risk })}>{tx("Riskte", "At risk")}</Button>
      <hr />
      <span className="th-time"><Slider label={tx("Zaman", "Time")} min={w.span.from} max={w.span.to} step={HOUR * 12} value={at ?? w.now} mark={w.now} origin={w.now} format={fmtTime} onChange={(t) => moment.set((m) => ({ ...m, at: Math.abs(t - w.now) < 6 * HOUR ? null : t }))} /></span>
      <Button kind="ghost" size="sm" disabled={at == null} onClick={() => moment.set((m) => ({ ...m, at: null }))}>{at == null ? tx("Şimdi", "Now") : fmtDay(at)}</Button>
      <span className="th-help"><Button kind="ghost" size="sm" icon={HelpIcon} tip={tx("Nasıl okunur?", "How to read it")} aria-label={tx("Nasıl okunur?", "How to read it")} onClick={() => light(flowTour(w))} /></span>
    </Dock>
  )
}
