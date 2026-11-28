import Beach02Icon from "@hugeicons/core-free-icons/Beach02Icon"
import CalendarAdd01Icon from "@hugeicons/core-free-icons/CalendarAdd01Icon"
import Invoice03Icon from "@hugeicons/core-free-icons/Invoice03Icon"
import Mic01Icon from "@hugeicons/core-free-icons/Mic01Icon"
import MoneyReceive01Icon from "@hugeicons/core-free-icons/MoneyReceive01Icon"
import TaskAdd01Icon from "@hugeicons/core-free-icons/TaskAdd01Icon"
import { requestVoiceNote } from "@/components/voicenote/voiceIntent"

/**
 * "Yeni"nin seçenekleri: Self Servis'in üç talebi, görev ve toplantı (Takvim'de açılır). Kısa adlar.
 * Karşılama çekmecesinin kapsülü ve Kadran'ın telefon çubuğundaki küre aynı listeyi kullanır.
 */
export const NEW_ITEMS = [
  { kind: "leave", label: "insight.welcome.menu.leave", icon: Beach02Icon, need: "selfService" },
  {
    kind: "expense",
    label: "insight.welcome.menu.expense",
    icon: Invoice03Icon,
    need: "selfService",
  },
  {
    kind: "advance",
    label: "insight.welcome.menu.advance",
    icon: MoneyReceive01Icon,
    need: "selfService",
  },
  { kind: "task", label: "insight.welcome.menu.task", icon: TaskAdd01Icon, need: "plan" },
  {
    kind: "meeting",
    label: "insight.welcome.menu.meeting",
    icon: CalendarAdd01Icon,
    need: "plan",
  },
]

/** Talebin açıldığı adres: görev ve toplantı Planlama'da, gerisi Self Servis'te. */
export const newItemPath = (kind) =>
  kind === "task" || kind === "meeting" ? `/plan?new=${kind}` : `/self-service?new=${kind}`

// Kadran'ın sırası (ürün sahibinin söylediği): izin, masraf, avans, toplantı, görev, sesli not.
const KADRAN_ORDER = ["leave", "expense", "advance", "meeting", "task"]

/**
 * Kadran'ın "Yeni" kısayolları (kürenin menüsü ve telefonun küresi): kişinin açabildiği talepler,
 * toplantı ve görev (adresle), sonda sesli not (header'daki pencere; To Do'yu görene). Kısa adlar.
 */
export function newActions(access, t, navigate) {
  const byKind = Object.fromEntries(NEW_ITEMS.map((it) => [it.kind, it]))
  const out = KADRAN_ORDER.map((k) => byKind[k])
    .filter((it) => access?.[it.need])
    .map((it) => ({
      key: it.kind,
      label: t(it.label),
      icon: it.icon,
      run: () => navigate(newItemPath(it.kind)),
    }))
  if (access?.todo)
    out.push({ key: "voice", label: t("voiceNote.open"), icon: Mic01Icon, run: requestVoiceNote })
  return out
}
