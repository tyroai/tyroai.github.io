import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { cn } from "@/lib/utils"
import "./recordWindow.css"

export function RecordBar({ title, onClose, closeLabel, children, after }) {
  return (
    <div className="rw-bar">
      <p className="rw-bar-title">{title}</p>
      <div className="rw-bar-actions">
        {children}
        {onClose && (
          <button type="button" onClick={onClose} aria-label={closeLabel} className="rw-close">
            <HugeiconsIcon icon={Cancel01Icon} aria-hidden="true" strokeWidth={2.2} />
          </button>
        )}
      </div>
      {after}
    </div>
  )
}

export function RecordButton({ icon, variant = "default", className, children, ...rest }) {
  return (
    <button
      type="button"
      {...rest}
      className={cn(
        "rw-btn",
        variant === "icon" && "rw-btn--icon",
        variant === "primary" && "rw-btn--primary",
        className,
      )}
    >
      {icon && <HugeiconsIcon icon={icon} aria-hidden="true" strokeWidth={1.8} />}
      {children}
    </button>
  )
}
