export function mergePromptText(current, text, last) {
  if (isUntouchedPick(current, last)) return text
  if (current.includes(String(text).trim())) return current
  return `${current.replace(/\s+$/, "")}\n\n${text}`
}

export function isUntouchedPick(current, last) {
  const cur = String(current ?? "").trim()
  return !cur || cur === String(last ?? "").trim()
}

export function promptPickUpdater(lastRef, text) {
  const last = lastRef.current
  lastRef.current = text
  return (current) => mergePromptText(current, text, last)
}
