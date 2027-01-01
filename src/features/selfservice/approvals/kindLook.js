import ArrowTurnBackwardIcon from "@hugeicons/core-free-icons/ArrowTurnBackwardIcon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Edit02Icon from "@hugeicons/core-free-icons/Edit02Icon"
import SentIcon from "@hugeicons/core-free-icons/SentIcon"
import StopCircleIcon from "@hugeicons/core-free-icons/StopCircleIcon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import UserSwitchIcon from "@hugeicons/core-free-icons/UserSwitchIcon"

// Tür simgesi ve tonu ortak (çan, Kadran): `components/common/approvals/approvalKind`.
export { KIND_ICON, KIND_TONE } from "@/components/common/approvals/approvalKind"

export const ACTION_ICON = {
  Approve: Tick02Icon,
  Reject: Cancel01Icon,
  RequestChange: Edit02Icon,
  Delegate: UserSwitchIcon,
  Resubmit: SentIcon,
  Recall: StopCircleIcon,
}

/** Görevin ana eylemi: dönen görevde Yeniden gönder, ötekilerde Onayla. */
export const primaryOf = (item) => (item.returned ? "Resubmit" : "Approve")

/** İkinci eylem: dönen görevde İptal et (Recall: akış durur, talep taslağa döner), ötekilerde Reddet. */
export const secondaryOf = (item) => (item.returned ? "Recall" : "Reject")

export const RETURNED_ICON = ArrowTurnBackwardIcon
