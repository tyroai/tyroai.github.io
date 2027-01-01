import { useEffect, useRef, useState } from "react"
import { applySlot } from "@/lib/promptTemplates"
import { newExpenseRow, valuesChanged } from "@/lib/requestForm"
import { carryOver, insertAt } from "@/features/selfservice/lib/requestFormItems"

export const MAX_ROWS = 25
export const MAX_RECEIPTS = MAX_ROWS
let seq = 0
const nextId = () => `r${++seq}`
const thumbUrl = (file) => (file.type.startsWith("image/") ? URL.createObjectURL(file) : null)
const revoke = (f) => f.url && URL.revokeObjectURL(f.url)

export function useExpenseRows(initial = null) {
  const [rows, setRows] = useState(() =>
    initial?.rows?.length
      ? initial.rows.slice(0, MAX_ROWS).map((values) => ({ id: nextId(), values: { ...values } }))
      : [newExpenseRow(nextId())],
  )
  const [active, setActive] = useState(() => rows[0].id)
  const [details, setDetails] = useState(() => new Set())
  const [receipts, setReceipts] = useState(() =>
    (initial?.receipts ?? [])
      .slice(0, MAX_RECEIPTS)
      .map(({ file, rotate = 0 }) => ({ id: nextId(), file, url: thumbUrl(file), rotate })),
  )

  const live = useRef(receipts)
  const dropped = useRef([])
  useEffect(() => {
    live.current = receipts
  }, [receipts])
  const release = useRef(0)
  useEffect(() => {
    clearTimeout(release.current)
    const all = live
    const gone = dropped
    return () => {
      release.current = setTimeout(() => {
        all.current.forEach(revoke)
        gone.current.forEach(revoke)
      }, 0)
    }
  }, [])

  const patch = (id, fn) => setRows((rs) => rs.map((r) => (r.id === id ? fn(r) : r)))
  const withValues = (id, fn) => patch(id, (r) => ({ ...r, values: fn(r.values) }))
  const insert = (at, row) => {
    if (rows.length >= MAX_ROWS) return null
    setRows((rs) => insertAt(rs, at, row))
    setActive(row.id)
    return row.id
  }

  return {
    rows,
    active,
    activate: setActive,
    details,
    showDetails: (id, open) =>
      setDetails((d) => {
        const next = new Set(d)
        if (open ?? !d.has(id)) next.add(id)
        else next.delete(id)
        return next
      }),
    set: (id, name, value) => withValues(id, (v) => applySlot("expense", v, name, value).values),
    addSlot: (id, field) =>
      withValues(id, (v) => ({ ...v, [field.name]: field.slot.addDefault(v) })),
    removeSlot: (id, name) =>
      withValues(id, (v) => {
        const next = { ...v }
        delete next[name]
        return next
      }),
    appendRows: (list) => {
      const blank = rows.length === 1 && !valuesChanged(newExpenseRow("x").values, rows[0].values)
      const base = blank ? [] : rows
      const room = Math.max(0, MAX_ROWS - base.length)
      const take = list.slice(0, room).map((values) => {
        const fresh = newExpenseRow(nextId())
        return { ...fresh, values: { ...fresh.values, ...values } }
      })
      if (take.length) {
        setRows([...base, ...take])
        setActive(take[0].id)
      }
      return { ids: take.map((r) => r.id), skipped: list.length - take.length, prev: rows }
    },
    placeRow: (id, merge, before = null) =>
      setRows((rs) => {
        if (rs.some((r) => r.id === id))
          return rs.map((r) => (r.id === id ? { ...r, values: merge(r.values) } : r))
        if (rs.length >= MAX_ROWS) return rs
        const fresh = newExpenseRow(id)
        const row = { ...fresh, values: merge(fresh.values) }
        const at = before ? rs.findIndex((r) => r.id === before) : -1
        return insertAt(rs, at < 0 ? rs.length : at, row)
      }),
    restoreRows: (prev) => {
      if (!prev?.length) return
      setRows(prev)
      setActive(prev[0].id)
    },
    append: () => {
      const fresh = newExpenseRow(nextId())
      fresh.values = carryOver(fresh.values, rows[rows.length - 1].values)
      return insert(rows.length, fresh)
    },
    insertAfter: (id) => {
      const at = rows.findIndex((r) => r.id === id)
      if (at < 0) return null
      const fresh = newExpenseRow(nextId())
      fresh.values = carryOver(fresh.values, rows[at].values)
      return insert(at + 1, fresh)
    },
    duplicate: (id) => {
      const at = rows.findIndex((r) => r.id === id)
      return insert(at + 1, newExpenseRow(nextId(), rows[at]))
    },
    remove: (id) => {
      if (rows.length < 2) return null
      const at = rows.findIndex((r) => r.id === id)
      if (at < 0) return null
      const row = rows[at]
      if (active === id) setActive(rows[at > 0 ? at - 1 : 1].id)
      setRows((rs) => rs.filter((r) => r.id !== id))
      return { row, at }
    },
    restore: (entry) => {
      if (!entry?.row) return
      setRows((rs) =>
        rs.length >= MAX_ROWS || rs.some((r) => r.id === entry.row.id)
          ? rs
          : insertAt(rs, Math.min(entry.at, rs.length), entry.row),
      )
      setActive(entry.row.id)
    },
    receipts,
    addReceipts: (files) => {
      const room = Math.max(0, MAX_RECEIPTS - receipts.length)
      const take = files.slice(0, room)
      if (take.length)
        setReceipts((list) => [
          ...list,
          ...take.map((file) => ({ id: nextId(), file, url: thumbUrl(file), rotate: 0 })),
        ])
      return files.length - take.length
    },
    removeReceipt: (fileId) => {
      const at = receipts.findIndex((f) => f.id === fileId)
      if (at < 0) return null
      dropped.current.push(receipts[at])
      setReceipts((list) => list.filter((f) => f.id !== fileId))
      return { file: receipts[at], at }
    },
    rotateReceipt: (fileId, step = 90) =>
      setReceipts((list) =>
        list.map((f) =>
          f.id === fileId ? { ...f, rotate: ((((f.rotate ?? 0) + step) % 360) + 360) % 360 } : f,
        ),
      ),
    restoreReceipt: (entry) => {
      if (!entry?.file) return
      setReceipts((list) =>
        list.length >= MAX_RECEIPTS || list.some((f) => f.id === entry.file.id)
          ? list
          : insertAt(list, Math.min(entry.at, list.length), entry.file),
      )
    },
  }
}
