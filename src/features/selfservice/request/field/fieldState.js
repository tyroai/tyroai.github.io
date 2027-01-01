export function fieldState({ filled, required = false, error = null }) {
  if (error) return "error"
  if (filled) return "done"
  return required ? "need" : null
}

export const isFilled = (value) => value != null && String(value).trim() !== ""
