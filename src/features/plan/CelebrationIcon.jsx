import { HugeiconsIcon } from "@hugeicons/react"
import Award01Icon from "@hugeicons/core-free-icons/Award01Icon"
import BirthdayCakeIcon from "@hugeicons/core-free-icons/BirthdayCakeIcon"

export function CelebrationIcon({ row, className, size = 12 }) {
  const cake = row.person?.icon === "cake"
  return (
    <HugeiconsIcon
      icon={cake ? BirthdayCakeIcon : Award01Icon}
      size={size}
      className={className}
      aria-hidden="true"
    />
  )
}
