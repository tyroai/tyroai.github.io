import { actionButton } from "./actionButtonClass"
import { cn } from "@/lib/utils"
import "./action-button.css"

export function ActionButton({ tone, size, iconOnly, className, type = "button", ref, ...props }) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(actionButton({ tone, size, iconOnly }), className)}
      {...props}
    />
  )
}
