import { actionButtonClass } from "./actionButtonClass"

export function ActionButton({ tone, size, iconOnly, className, type = "button", ref, ...props }) {
  return <button ref={ref} type={type} className={actionButtonClass({ tone, size, iconOnly, className })} {...props} />
}
