import { useCallback, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { calendarChanged } from "@/hooks/useCalendarEvents"
import { useLocale } from "@/hooks/useLocale"
import { requestOpenChat, setPendingAsk } from "@/lib/chatBus"
import { createFocusBlock } from "@/lib/focusWindow"
import { STATUS } from "@/lib/graph"
import { notify } from "@/lib/notify"
import { clock, dayLong } from "../lib/planText"

const AGENT = "tyroOffice"

/**
 * Sayfanın işleri: öneriyi takvime ekleme, odak bloğu, görevi güne alma, TYRO'ya soru. Takvime
 * yazan her iş kişinin tıklamasıyla başlar; kendiliğinden yazma yok.
 */
export function usePlanActions() {
  const { t, locale } = useLocale()
  const { instance, accounts } = useMsal()
  // Geçilen ya da eklenen önerinin görevi: bu oturumda yeniden önerilmez.
  const [gone, setGone] = useState(() => new Set())
  const [wanted, setWanted] = useState([])
  // "Başka saat" ile seçilen saat: görev kimliği → `{ start, end }` (takvime henüz yazılmadı).
  const [moved, setMoved] = useState(() => new Map())
  const [busy, setBusy] = useState(null)

  const book = useCallback(
    async (id, { start, end, subject }) => {
      setBusy(id)
      const res = await createFocusBlock(instance, accounts[0], { start, end, subject })
      setBusy(null)
      if (res.status !== STATUS.ready) {
        notify.error(t("plan.suggest.failed"))
        return false
      }
      notify.success(
        t("plan.suggest.added", { time: `${clock(start, locale)}–${clock(end, locale)}` }),
      )
      calendarChanged()
      return true
    },
    [instance, accounts, t, locale],
  )

  const drop = (id) => setGone((s) => new Set(s).add(id))

  const addSuggestion = useCallback(
    async (s) => {
      const ok = await book(s.id, { start: s.start, end: s.end, subject: s.task.title })
      if (ok) drop(s.task.id)
    },
    [book],
  )
  const skipSuggestion = useCallback((s) => drop(s.task.id), [])
  // Hatırlatmayı bu oturumda kapatır (kimlikler görev kimlikleriyle çakışmaz: `tür:…`).
  const dismiss = useCallback((id) => drop(id), [])
  const findSlot = useCallback((task) => {
    setGone((s) => {
      if (!s.has(task.id)) return s
      const next = new Set(s)
      next.delete(task.id)
      return next
    })
    setWanted((w) => [task.id, ...w.filter((id) => id !== task.id)])
  }, [])

  /** Seçilen saate odak bloğu. */
  const addFocus = useCallback(
    (start, end) => book("focus", { start, end, subject: t("widgets.focusWindow.subject") }),
    [book, t],
  )
  /** Önerinin saatini değiştirir; görev öneriler arasında değilse öne alınır. */
  const moveSuggestion = useCallback((task, start, end) => {
    setMoved((m) => new Map(m).set(task.id, { start, end }))
    setGone((s) => {
      if (!s.has(task.id)) return s
      const next = new Set(s)
      next.delete(task.id)
      return next
    })
    setWanted((w) => [task.id, ...w.filter((id) => id !== task.id)])
  }, [])

  const ask = useCallback((question) => {
    if (!question?.trim()) return
    setPendingAsk({ question: question.trim(), agent: AGENT })
    requestOpenChat({ focusComposer: false })
  }, [])

  const moveTask = useCallback(
    async (board, id, key) => {
      const task = board.tasks.find((x) => x.id === id)
      if (!task || task.dueKey === key) return
      const ok = await board.updateTask(id, { dueKey: key })
      if (ok)
        notify.success(
          t("plan.drag.moved", {
            day: dayLong(new Date(`${key}T00:00:00`), locale),
            title: task.title,
          }),
        )
    },
    [t, locale],
  )

  return {
    gone,
    wanted,
    moved,
    busy,
    addSuggestion,
    skipSuggestion,
    dismiss,
    findSlot,
    addFocus,
    moveSuggestion,
    ask,
    moveTask,
  }
}
