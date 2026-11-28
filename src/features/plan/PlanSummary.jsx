import { useMemo } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import BirthdayCakeIcon from "@hugeicons/core-free-icons/BirthdayCakeIcon"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import Flag02Icon from "@hugeicons/core-free-icons/Flag02Icon"
import Sun03Icon from "@hugeicons/core-free-icons/Sun03Icon"
import Target02Icon from "@hugeicons/core-free-icons/Target02Icon"
import TaskDone01Icon from "@hugeicons/core-free-icons/TaskDone01Icon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"
import { useLocale } from "@/hooks/useLocale"
import { SlotPicker } from "./SlotPicker"
import { planSummary } from "./lib/planSummary"
import { loadText } from "./lib/planText"
import "./planSummary.css"

const FACE = {
  meetings: { icon: Calendar03Icon, tone: "meeting" },
  tasks: { icon: TaskDone01Icon, tone: "task" },
  focus: { icon: Target02Icon, tone: "focus" },
  myLeave: { icon: Sun03Icon, tone: "leave" },
  team: { icon: UserGroupIcon, tone: "teamLeave" },
  celebrations: { icon: BirthdayCakeIcon, tone: "celebration" },
  holidays: { icon: Flag02Icon, tone: "holiday" },
}

function Face({ tile }) {
  const face = FACE[tile.id]
  return (
    <>
      <span className="psm-ic" aria-hidden="true">
        <HugeiconsIcon icon={face.icon} />
      </span>
      <span className="psm-text">
        <span className="psm-v">{tile.value}</span>
        <span className="psm-l">
          {tile.label}
          {tile.late && <span className="psm-late"> · {tile.late}</span>}
        </span>
      </span>
    </>
  )
}

/**
 * Yük grafiğinin altında, aynı kartta: dönemin karoları (toplantı, görev, odak, izinler, kutlama,
 * tatil) iki sütunda, en dolu önce, sıfırlar yok. Toplantı ve görev listeyi filtreler, odak saat
 * seçiciyi açar, gün karoları ilk o güne gider.
 */
export function PlanSummary({ data, slot, act, go }) {
  const { t, locale } = useLocale()
  const tiles = useMemo(
    () => planSummary(data.stats, data.allSections, t, locale, (m) => loadText(t, m)),
    [data.stats, data.allSections, t, locale],
  )
  if (data.loading) {
    return (
      <ul className="psm" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <li key={i} className="psm-skel-tile">
            <span className="psm-ic ms-skeleton" />
            <span className="ms-skeleton psm-skel" />
          </li>
        ))}
      </ul>
    )
  }
  if (!tiles.length) return null
  const press = (tile) =>
    tile.id === "meetings" || tile.id === "tasks"
      ? () => go.filter(tile.id)
      : tile.firstKey
        ? () => go.day(tile.firstKey)
        : undefined
  return (
    <ul className="psm" data-private="">
      {tiles.map((tile) => (
        <li key={tile.id} data-tone={FACE[tile.id].tone}>
          {tile.id === "focus" ? (
            <SlotPicker {...slot} onPick={act.addFocus}>
              <button type="button" className="psm-btn" title={t("plan.stats.addFocus")}>
                <Face tile={tile} />
              </button>
            </SlotPicker>
          ) : (
            <button type="button" className="psm-btn" onClick={press(tile)}>
              <Face tile={tile} />
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}
