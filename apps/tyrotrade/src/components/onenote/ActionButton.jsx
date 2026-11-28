import { actionButtonClass } from "./actionButtonClass"

/** OneNote yüzeyinin düğmesi (tyroAI'ın `ActionButton`unun yerel karşılığı): ton + boy + yalnız simge. */
export function ActionButton({ tone, size, iconOnly, className, type = "button", ref, ...props }) {
  return <button ref={ref} type={type} className={actionButtonClass({ tone, size, iconOnly, className })} {...props} />
}
