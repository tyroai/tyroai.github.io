import { useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import { showResultToast } from "@/lib/refreshToast"

export function useQuickAdd(board, today) {
  const { t } = useLocale()
  const [busy, setBusy] = useState(false)

  function quickAdd(title) {
    const res = board.addTask({ title, dueKey: today })
    if (!res) return false
    setBusy(true)
    res.promise
      .then((task) => {
        if (task) showResultToast({ title: t("todo.hero.added"), detail: t("todo.hero.addHint") })
      })
      .finally(() => setBusy(false))
    return true
  }

  return { busy, quickAdd }
}
