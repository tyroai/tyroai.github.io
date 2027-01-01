import Flag02Icon from "@hugeicons/core-free-icons/Flag02Icon"
import LeftToRightListBulletIcon from "@hugeicons/core-free-icons/LeftToRightListBulletIcon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"

export function listIcon(list) {
  if (list?.kind === "flagged") return Flag02Icon
  if (list?.isShared) return UserGroupIcon
  return LeftToRightListBulletIcon
}
