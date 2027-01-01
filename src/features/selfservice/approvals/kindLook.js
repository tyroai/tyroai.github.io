import ArrowTurnBackwardIcon from "@hugeicons/core-free-icons/ArrowTurnBackwardIcon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Edit02Icon from "@hugeicons/core-free-icons/Edit02Icon"
import SentIcon from "@hugeicons/core-free-icons/SentIcon"
import StopCircleIcon from "@hugeicons/core-free-icons/StopCircleIcon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import UserSwitchIcon from "@hugeicons/core-free-icons/UserSwitchIcon"

export { KIND_ICON, KIND_TONE } from "@/components/common/approvals/approvalKind"

export const ACTION_ICON = {
  Approve: Tick02Icon,
  Reject: Cancel01Icon,
  RequestChange: Edit02Icon,
  Delegate: UserSwitchIcon,
  Resubmit: SentIcon,
  Recall: StopCircleIcon,
}

export const primaryOf = (item) => (item.returned ? "Resubmit" : "Approve")

export const secondaryOf = (item) => (item.returned ? "Recall" : "Reject")

export const RETURNED_ICON = ArrowTurnBackwardIcon
