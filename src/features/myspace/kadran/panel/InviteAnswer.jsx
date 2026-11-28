import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { HugeiconsIcon } from "@hugeicons/react"
import CancelCircleIcon from "@hugeicons/core-free-icons/CancelCircleIcon"
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon"
import HelpCircleIcon from "@hugeicons/core-free-icons/HelpCircleIcon"
import { useLocale } from "@/hooks/useLocale"

// Yanıtın simgesi durum dilinde: kabul yeşil, belki sarı, ret kırmızı.
const ACTIONS = [
  ["accept", "myspace.invite.accept", CheckmarkCircle02Icon, "text-success-ink"],
  ["tentativelyAccept", "myspace.invite.tentative", HelpCircleIcon, "text-warning-ink"],
  ["decline", "myspace.invite.decline", CancelCircleIcon, "text-danger-ink"],
]

/**
 * Davete Kadran'dan yanıt: "Yanıtla" cam kapsülü → Kabul et · Belki · Reddet (uygulamanın kendi
 * yolu, düzenleyiciye bildirimli; tekrarlayan toplantıda yanıt seriye). Outlook'a gitmeye gerek yok.
 */
export function InviteAnswer({ item, onAnswer, primary = false }) {
  const { t } = useLocale()
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button type="button" className={primary ? "kd-primary kd-press" : "kd-soft kd-press"}>
          {t("kadran.act.reply")}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        {ACTIONS.map(([action, label, icon, tone]) => (
          <DropdownMenuItem key={action} onSelect={() => onAnswer(item, action)}>
            <HugeiconsIcon icon={icon} strokeWidth={1.9} aria-hidden="true" className={tone} />
            {t(label)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
