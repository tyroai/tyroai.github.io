// Veri seti seçici: ana uygulamadaki başlık düğmesinin aynısı. Seçim bütün tyro uygulamalarında ortaktır; sayfa o setle yeniden açılır.
import { useRef, useState } from "react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import Car01Icon from "@hugeicons/core-free-icons/Car01Icon"
import CpuIcon from "@hugeicons/core-free-icons/CpuIcon"
import DatabaseIcon from "@hugeicons/core-free-icons/DatabaseIcon"
import Layers01Icon from "@hugeicons/core-free-icons/Layers01Icon"
import Restaurant01Icon from "@hugeicons/core-free-icons/Restaurant01Icon"
import Stethoscope02Icon from "@hugeicons/core-free-icons/Stethoscope02Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import WashingMachineIcon from "@hugeicons/core-free-icons/WashingMachineIcon"
import WheatIcon from "@hugeicons/core-free-icons/WheatIcon"
import { DATASETS, datasetId, switchDataset } from "@tyro/world/datasets.js"
import { Pop } from "./controls.jsx"
import { Icon } from "./Icon.jsx"
import { tx } from "./lib/format.js"

const ICONS = { layers: Layers01Icon, washing: WashingMachineIcon, cpu: CpuIcon, wheat: WheatIcon, car: Car01Icon, food: Restaurant01Icon, health: Stethoscope02Icon }
const say = (o) => tx(o.tr, o.en)

export function SetPicker() {
  const [open, set] = useState(false), ref = useRef(null), now = datasetId(), here = DATASETS.find((d) => d.id === now) ?? DATASETS[0]
  return (
    <>
      <button ref={ref} type="button" className="ty-set" aria-haspopup="listbox" aria-expanded={open} aria-label={`${tx("Veri seti", "Dataset")}: ${say(here.label)}`} onClick={() => set((v) => !v)}><Icon of={DatabaseIcon} size={15} /><span>{say(here.label)}</span><Icon of={ArrowDown01Icon} size={13} /></button>
      <Pop anchor={ref} open={open} onClose={() => set(false)} align="end" label={tx("Veri seti", "Dataset")} width="20rem">
        <div className="ty-sets">{DATASETS.map((d) => <button key={d.id} type="button" aria-pressed={d.id === now} onClick={() => (d.id === now ? set(false) : switchDataset(d.id))}><i><Icon of={ICONS[d.icon] ?? Layers01Icon} size={18} /></i><span><b>{say(d.label)}</b><small>{say(d.desc)}</small></span>{d.id === now && <Icon of={Tick02Icon} size={16} weight={2} />}</button>)}</div>
      </Pop>
    </>
  )
}
/** Telefonda üst şerit dar: aynı seçim kişi menüsünde satır satır durur */
export const setMenu = () => DATASETS.map((d) => ({ id: `set-${d.id}`, label: say(d.label), icon: ICONS[d.icon] ?? Layers01Icon, on: d.id === datasetId(), run: () => d.id !== datasetId() && switchDataset(d.id) }))
