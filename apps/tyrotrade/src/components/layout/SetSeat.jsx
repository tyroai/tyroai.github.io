// Veri seti seçici: kitin başlık düğmesi, Trade'in seçili diliyle. Telefonda aynı seçim kişi menüsünde satır satır durur.
import { HugeiconsIcon } from "@hugeicons/react"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { useLocale } from "@/hooks/useLocale"
import { setLocale } from "@tyro/ui/lib/format.js"
import { SetPicker, setMenu } from "@tyro/ui/SetPicker.jsx"
import { ITEM } from "./user-menu/menuStyles"

const speak = (locale) => setLocale(locale === "tr" ? "tr" : "en") // kitin dili uygulamanınkine uyar
export function SetSeat() {
  const { locale } = useLocale()
  speak(locale)
  return <span className="ty fam-set"><SetPicker key={locale} /></span>
}
export function SetRows() {
  const { locale } = useLocale()
  speak(locale)
  return (
    <>
      {setMenu().map((s) => <DropdownMenuItem key={s.id} className={ITEM} onClick={s.run}><HugeiconsIcon icon={s.icon} strokeWidth={1.8} /><span className="flex-1">{s.label}</span>{s.on && <HugeiconsIcon icon={Tick02Icon} strokeWidth={2} />}</DropdownMenuItem>)}
      <DropdownMenuSeparator />
    </>
  )
}
