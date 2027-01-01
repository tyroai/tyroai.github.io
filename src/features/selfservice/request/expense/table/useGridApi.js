import { useLayoutEffect, useMemo, useRef } from "react"
import {
  firstEmptyColumn,
  isColumnEmpty,
  neighbourOf,
} from "@/features/selfservice/lib/expenseColumns"
import { focusAction, focusCell } from "./gridFocus"

const isAddKey = (e) => e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyN"
const mod = (e) => (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey
const isUndoKey = (e) => mod(e) && e.key?.toLowerCase() === "z"
const isCopyKey = (e) => mod(e) && e.code === "KeyD"
const isSubmitKey = (e) => mod(e) && e.key === "Enter"
const isTyping = (el) =>
  el?.tagName === "INPUT" || el?.tagName === "TEXTAREA" || el?.isContentEditable

export function useGridApi({ form, idBase, columns, undo, paste }) {
  const live = useRef({ form, columns, undo, paste })
  useLayoutEffect(() => {
    live.current = { form, columns, undo, paste }
  })

  return useMemo(() => {
    const exp = () => live.current.form.expense
    const startOf = (id) => () => {
      const row = exp().rows.find((r) => r.id === id)
      return row ? firstEmptyColumn(live.current.columns.visible, row.values) : null
    }
    const add = (afterId) => {
      const e = exp()
      const id = afterId && e.insertAfter ? e.insertAfter(afterId) : e.append()
      focusCell(idBase, id, startOf(id))
    }
    const restore = () => {
      const u = live.current.undo
      if (!u.last) return
      exp().restore(u.last.entry)
      focusCell(idBase, u.last.entry.row.id)
      u.clear()
    }
    const copyAbove = (cell) => {
      const name = cell.dataset.cell
      const rows = exp().rows
      const at = rows.findIndex((r) => r.id === cell.closest("[data-row]")?.dataset.row)
      if (!name || at < 1) return
      const value = rows[at - 1].values[name]
      if (value === undefined) exp().removeSlot(rows[at].id, name)
      else exp().set(rows[at].id, name, value)
    }
    return {
      add,
      restore,
      set: (id, name, value) => exp().set(id, name, value),
      details: (id, open) => exp().showDetails(id, open),
      pin: (name) => live.current.columns.show(name),
      copy: (id) => focusCell(idBase, exp().duplicate(id), live.current.columns.visible[0]),
      remove: (id, n) => {
        const next = neighbourOf(
          exp().rows.map((r) => r.id),
          id,
        )
        const entry = exp().remove(id)
        if (!entry) return
        live.current.undo.push({ entry, n })
        focusAction(idBase, next, "remove")
      },
      onPaste: (e) => {
        const p = live.current.paste
        const cell = e.target.closest?.("[data-cell]")
        if (!p || e.defaultPrevented || (isTyping(e.target) && !cell)) return
        if (!p.run(e.clipboardData?.getData("text/plain"), cell?.dataset.cell ?? null)) return
        e.preventDefault()
        live.current.undo.clear()
      },
      onKeyDown: (e) => {
        if (e.nativeEvent?.isComposing || e.defaultPrevented) return
        if (isAddKey(e)) {
          e.preventDefault()
          add()
          return
        }
        if (isSubmitKey(e)) {
          e.preventDefault()
          e.currentTarget.closest("form")?.requestSubmit()
          return
        }
        const cell = isCopyKey(e) ? e.target.closest?.("[data-cell]") : null
        if (cell) {
          e.preventDefault()
          copyAbove(cell)
          return
        }
        if (isUndoKey(e) && !isTyping(e.target)) {
          if (live.current.undo.last) {
            e.preventDefault()
            restore()
            return
          }
          if (live.current.paste?.canUndo()) {
            e.preventDefault()
            live.current.paste.undo()
            return
          }
        }
        if (e.key !== "Enter" || e.target.tagName !== "INPUT") return
        if (e.target.closest("[data-details]")) return e.preventDefault()
        const name = e.target.dataset.cell
        if (!name) return
        e.preventDefault()
        const rows = exp().rows
        const at = rows.findIndex((r) => r.id === e.target.closest("[data-row]")?.dataset.row)
        if (at < 0) return
        const next = rows[at + (e.shiftKey ? -1 : 1)]
        if (next) return focusCell(idBase, next.id, name)
        if (e.shiftKey) return
        const row = rows[at]
        if (isColumnEmpty("amount", row.values) && isColumnEmpty("category", row.values))
          return focusCell(idBase, row.id, startOf(row.id))
        add()
      },
    }
  }, [idBase])
}
