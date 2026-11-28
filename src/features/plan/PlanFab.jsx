import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Add01Icon from "@hugeicons/core-free-icons/Add01Icon"
import MagicWand01Icon from "@hugeicons/core-free-icons/MagicWand01Icon"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import Sun03Icon from "@hugeicons/core-free-icons/Sun03Icon"
import Target02Icon from "@hugeicons/core-free-icons/Target02Icon"
import TaskDone01Icon from "@hugeicons/core-free-icons/TaskDone01Icon"
import { BottomSheet } from "@/components/common/BottomSheet"
import { Fab } from "@/components/common/Fab"
import { useLocale } from "@/hooks/useLocale"
import { PlanNarrateSheet } from "./PlanNarrate"
import { SlotPicker } from "./SlotPicker"

/**
 * Telefonun tek oluşturma girişi: sağ altta yüzen "+" ve alttan çekmecede seçenekler (araç
 * çubuğundaki düğmelerin yerine; başta Anlat). Odak seçilince çekmece kapanır, saat seçici düğmeye yaslı açılır.
 */
export function PlanFab({ create, slot }) {
  const { t, locale } = useLocale()
  const [open, setOpen] = useState(false)
  const [focus, setFocus] = useState(false)
  const [tell, setTell] = useState(false)
  const pick = (fn) => () => {
    setOpen(false)
    fn()
  }
  const rows = [
    // Anlat ilk satır (Türkçe): çekmece kapanır, Anlat kendi çekmecesinde açılır.
    locale === "tr" && [
      "narrate",
      MagicWand01Icon,
      () => requestAnimationFrame(() => setTell(true)),
    ],
    ["meeting", Calendar03Icon, create.meeting],
    ["task", TaskDone01Icon, create.task],
    ["focus", Target02Icon, () => requestAnimationFrame(() => setFocus(true))],
    create.leave && ["leave", Sun03Icon, create.leave],
  ].filter(Boolean)
  return (
    <>
      <SlotPicker {...slot} open={focus} onOpenChange={setFocus} onPick={create.focus}>
        <Fab
          icon={Add01Icon}
          label={t("plan.new.label")}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        />
      </SlotPicker>
      <BottomSheet open={open} onOpenChange={setOpen} title={t("plan.new.label")} closeOnBack>
        <ul className="pf">
          {rows.map(([key, icon, run]) => (
            <li key={key}>
              <button type="button" className="pf-row" data-k={key} onClick={pick(run)}>
                <span className="pf-ico" aria-hidden="true">
                  <HugeiconsIcon icon={icon} />
                </span>
                <span className="pf-label">{t(`plan.new.${key}`)}</span>
              </button>
            </li>
          ))}
        </ul>
      </BottomSheet>
      <PlanNarrateSheet narrate={create.narrate} open={tell} onOpenChange={setTell} />
    </>
  )
}
