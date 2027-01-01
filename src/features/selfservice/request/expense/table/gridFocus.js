const FIRST = "[data-cell] button:not(:disabled), [data-cell] input"

const rowEl = (idBase, rowId) => document.getElementById(`${idBase}-${rowId}`)

function soon(find) {
  const el = find()
  if (el) return el.focus()
  requestAnimationFrame(() => find()?.focus())
}

export function focusCell(idBase, rowId, name) {
  if (!rowId) return
  soon(() => {
    const row = rowEl(idBase, rowId)
    if (!row) return null
    const field = typeof name === "function" ? name() : name
    const cell = field ? document.getElementById(`${idBase}-${rowId}-${field}`) : null
    return cell ?? row.querySelector(FIRST)
  })
}

export function focusAction(idBase, rowId, action) {
  if (!rowId) return
  requestAnimationFrame(() => {
    const row = rowEl(idBase, rowId)
    const btn = row?.querySelector(`[data-action='${action}']`)
    const el = btn && !btn.disabled ? btn : row?.querySelector(FIRST)
    el?.focus()
  })
}
