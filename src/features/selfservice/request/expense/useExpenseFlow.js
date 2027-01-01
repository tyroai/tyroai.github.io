import { useEffect, useMemo, useRef, useState } from "react"
import { revealHeadReceipts } from "./receipts/headReceipts"

function focusRow(idBase, id) {
  requestAnimationFrame(() => {
    const el = id ? document.getElementById(`${idBase}-${id}`) : null
    el?.scrollIntoView({ block: "nearest" })
    const box = el ?? document
    box
      .querySelector("[data-row-start] button, [data-row-start] input, [data-cell] button")
      ?.focus()
  })
}

function focusHead(idBase) {
  requestAnimationFrame(() => {
    const cell = document.getElementById(`${idBase}-head-owner`)
    cell?.focus()
    if (document.activeElement !== cell) document.getElementById(`${idBase}-head-toggle`)?.focus()
  })
}

export function useExpenseFlow({ form, kind, idBase }) {
  const expense = kind === "expense"
  const [review, setReview] = useState(null)
  const [skipped, setSkipped] = useState(0)
  const list = form.expense.receipts
  const latest = useRef(form.expense)
  useEffect(() => {
    latest.current = form.expense
  })
  const bar = useMemo(
    () => ({
      list,
      skipped,
      add: (files) => {
        const left = latest.current.addReceipts(files)
        setSkipped(left)
        return left
      },
      remove: (id) => {
        setSkipped(0)
        return latest.current.removeReceipt(id)
      },
      restore: (entry) => latest.current.restoreReceipt(entry),
      rotate: (id, step) => latest.current.rotateReceipt(id, step),
    }),
    [list, skipped],
  )
  return {
    expense,
    started: true,
    review,
    setReview,
    reviewing: expense,
    receipts: expense ? bar : null,
    add: (files) => {
      bar.add(files)
      revealHeadReceipts(idBase)
    },
    edit: (id) => {
      setReview(null)
      if (!id) return focusHead(idBase)
      form.expense.activate(id)
      focusRow(idBase, id)
    },
  }
}
