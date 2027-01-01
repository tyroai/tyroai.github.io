import { useEffect, useRef, useState } from "react"
import {
  HEADER_MAX,
  addHeaderWidget,
  headerEligible,
  headerState,
  inHeader,
  removeHeaderWidget,
  setHeaderLook,
  useHeaderWidgets,
} from "@/components/layout/headerWidgets/headerStore"
import { flashHeaderWidget } from "@/components/layout/headerWidgets/headerFlash"
import { useLocale } from "@/hooks/useLocale"
import { onToHeader } from "@/lib/boardEdit"
import { notify } from "@/lib/notify"
import { focusSlot } from "./focusSlot"
import { members, shownId } from "./layoutOps"

const UNDO_MS = 8000

export function useHeaderMove({ editing, layout, slot, name, setNotice, focusAfter }) {
  const { t } = useLocale()
  const [ask, setAsk] = useState(null)
  const headerItems = useHeaderWidgets().items
  const asked = ask && slot(ask.id)
  const valid = Boolean(
    asked &&
    ask.editing === editing &&
    members(asked).includes(ask.memberId) &&
    !headerItems.includes(ask.memberId),
  )
  if (ask && !valid) setAsk(null)

  function blocked(memberId) {
    if (!headerEligible(memberId))
      notify.info(t("headerWidgets.notEligible", { name: name(memberId) }))
    else if (inHeader(memberId)) notify.info(t("headerWidgets.already", { name: name(memberId) }))
    else if (headerState().items.length >= HEADER_MAX)
      notify.warning(t("headerWidgets.full", { n: HEADER_MAX }))
    else return false
    return true
  }

  function begin(id) {
    const it = slot(id)
    if (!it) return false
    const memberId = shownId(it)
    if (blocked(memberId)) return false
    setAsk({ id, memberId, editing })
    return true
  }

  function choose(kind) {
    const a = valid ? ask : null
    setAsk(null)
    if (!a) return
    const it = slot(a.id)
    const focusBack = (ctl) =>
      requestAnimationFrame(() => focusSlot({ id: a.id, zone: it?.zone, ctl }))
    if (!kind) return focusBack(editing ? "header" : "handle")
    if (blocked(a.memberId)) return focusBack(editing ? "back" : "handle")
    addHeaderWidget(a.memberId)
    setHeaderLook(a.memberId, layout.lookOf(a.memberId))
    flashHeaderWidget(a.memberId)
    const prev = kind === "move" ? layout.remove(a.id, a.memberId) : null
    if (prev) focusAfter(it, a.memberId, editing ? "back" : "handle")
    else focusBack(editing ? "back" : "handle")
    notify.info(
      t(kind === "move" ? "widgets.say.toHeader" : "widgets.say.copiedToHeader", {
        name: name(a.memberId),
      }),
      {
        duration: UNDO_MS,
        action: {
          label: t("widgets.undo"),
          onClick: () => {
            if (prev) layout.restore(prev)
            removeHeaderWidget(a.memberId)
            setNotice(
              t(prev ? "widgets.say.restored" : "headerWidgets.say.removed", {
                name: name(a.memberId),
              }),
            )
          },
        },
      },
    )
  }

  const latest = useRef(begin)
  useEffect(() => {
    latest.current = begin
  })
  useEffect(() => (editing ? onToHeader((id) => latest.current(id)) : undefined), [editing])

  return { headerChoice: valid ? ask : null, askHeader: begin, chooseHeader: choose }
}
