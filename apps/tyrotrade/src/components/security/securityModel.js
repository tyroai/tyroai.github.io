import Building03Icon from "@hugeicons/core-free-icons/Building03Icon"
import File01Icon from "@hugeicons/core-free-icons/File01Icon"
import ShieldKeyIcon from "@hugeicons/core-free-icons/ShieldKeyIcon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"

export const VIEWS = [
  { id: "people", labelKey: "security.view.people", icon: UserGroupIcon },
  { id: "routes", labelKey: "security.view.routes", icon: File01Icon },
  { id: "centers", labelKey: "security.view.centers", icon: Building03Icon },
  { id: "roles", labelKey: "security.view.roles", icon: ShieldKeyIcon },
]

export { foldSearch } from "@/lib/foldSearch"
