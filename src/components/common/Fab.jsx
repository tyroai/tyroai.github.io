import { createPortal } from "react-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "@/lib/utils"
import "./fab.css"

export function Fab({ icon, label, title, docked = true, className, children, ref, ...rest }) {
  const button = (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={title === undefined ? label : title}
      className={cn("fab", docked && "fab-dock", className)}
      {...rest}
    >
      {children ?? (
        <HugeiconsIcon icon={icon} className="fab-icon" strokeWidth={2.2} aria-hidden="true" />
      )}
    </button>
  )
  return docked ? createPortal(button, document.body) : button
}
