import { HugeiconsIcon } from "@hugeicons/react"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { Under } from "../PickName"
import { useReport } from "../ReportContext"

/** Seçilebilir satır: kutu, ad (yanında yeri ya da türü) ve kaç talep olduğu. */
export function Option({ name, under, count, picked, onPick, person }) {
  const { words } = useReport()
  return (
    <li data-private={person ? "" : undefined}>
      <button type="button" className="trp-option w-full" aria-pressed={picked} onClick={onPick}>
        <span className="trp-check" aria-hidden="true">
          <HugeiconsIcon icon={Tick02Icon} strokeWidth={2.6} />
        </span>
        <span>
          {name}
          {under && <Under>{under}</Under>}
        </span>
        <span>{words.num(count)}</span>
      </button>
    </li>
  )
}
