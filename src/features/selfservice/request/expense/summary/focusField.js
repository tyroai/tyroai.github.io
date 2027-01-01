import { formErrors } from "@/lib/requestForm"

const DETAIL = new Set(["note", "location", "people"])
const FIRST =
  "[data-row-start] button, [data-row-start] input, [data-cell] button, [data-cell] input"
const FIRST_BUTTON = "[data-row-start] button, [data-cell] button"

const lineOf = (idBase, rowId) => document.getElementById(`${idBase}-${rowId}`)
const coarse = () => Boolean(window.matchMedia?.("(pointer: coarse)").matches)
const later = (fn) => requestAnimationFrame(() => requestAnimationFrame(fn))

export function fieldOf(idBase, rowId, field) {
  const own = document.getElementById(`${idBase}-${rowId}-${field}`)
  if (own) return own
  const cell = lineOf(idBase, rowId)?.querySelector(`[data-cell="${field}"]`)
  if (!cell) return null
  return cell.matches("button, input") ? cell : cell.querySelector("button, input")
}

function reveal(el) {
  const box = el.closest(".overflow-y-auto")?.getBoundingClientRect()
  const at = el.getBoundingClientRect()
  if (!box || at.top < box.top + 48 || at.bottom > box.bottom - 8)
    el.scrollIntoView({ block: "center" })
  el.focus({ preventScroll: true })
}

const shown = (el) => Boolean(el?.getClientRects().length)

export function focusField(expense, idBase, rowId, field) {
  const now = fieldOf(idBase, rowId, field)
  if (shown(now)) return reveal(now)
  expense.activate(rowId)
  if (DETAIL.has(field)) expense.showDetails(rowId, true)
  later(() => {
    const el = fieldOf(idBase, rowId, field)
    if (el) reveal(el)
  })
}

export function focusFirstEmpty(idBase, row) {
  if (!row) return
  later(() => {
    const line = lineOf(idBase, row.id)
    if (!line) return
    const touch = coarse()
    const empty = Object.keys(formErrors("expense", row.values))
      .map((name) => fieldOf(idBase, row.id, name))
      .filter((el) => shown(el) && !(touch && el.tagName === "INPUT"))
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
    const el = empty[0] ?? line.querySelector(touch ? FIRST_BUTTON : FIRST)
    if (!el) return
    el.focus({ preventScroll: true })
    el.scrollIntoView({ block: "nearest" })
  })
}
