import { useCallback, useSyncExternalStore } from "react"
import { useMsal } from "@azure/msal-react"
import { useLocale } from "@/hooks/useLocale"
import { causeText, withCause } from "@/lib/causeText"
import { getSnapshot, setHandoff, subscribe } from "@/features/feed/lib/forYouSession"
import { STATUS, requestGraphScopes } from "@/lib/graph"
import { showResultToast } from "@/lib/refreshToast"
import { TODO_SCOPES } from "@/lib/todo"
import { createTaskFromMail } from "@/lib/todoBoard"

const EMPTY = Object.freeze({ key: null, opened: new Set(), todo: new Map() })

export function useForYouSession(key) {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  return key && snap.key === key ? snap : EMPTY
}

export function useMailHandoff() {
  const { t } = useLocale()
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = account?.homeAccountId ?? null
  const session = useForYouSession(key)

  const entryOf = useCallback((id) => session.todo.get(id) ?? null, [session])

  const add = useCallback(
    async (item, { onDone } = {}) => {
      if (!account || !key || !item?.id) return
      const live = getSnapshot()
      if (live.key === key && live.todo.has(item.id)) return
      setHandoff(key, item.id, { state: "busy" })
      const res = await createTaskFromMail(instance, account, {
        title: item.subject || t("feed.noSubject"),
        note: t("feed.important.taskNote", { author: item.author }),
        webUrl: item.webLink,
        important: item.importance === "high",
      })
      if (res.status === STATUS.ready) {
        setHandoff(key, item.id, {
          state: "done",
          listId: res.task?.listId ?? null,
          taskId: res.task?.id ?? null,
          listName: res.listName ?? "",
        })
        showResultToast({
          title: t("feed.important.toTodoDone"),
          detail: [
            t("feed.important.todo.addedBody", { list: res.listName || t("nav.todo") }),
            item.flag === "flagged" ? t("feed.important.todo.flaggedNote") : null,
          ]
            .filter(Boolean)
            .join(" "),
        })
        onDone?.()
      } else if (res.status === STATUS.denied) {
        setHandoff(key, item.id, { state: "connect" })
      } else {
        setHandoff(key, item.id, null)
        showResultToast({
          state: "error",
          title: t("feed.important.toTodoFailed"),
          detail: withCause(t("feed.important.todo.failedBody"), causeText(t, res.detail)),
        })
      }
    },
    [account, key, instance, t],
  )

  const connect = useCallback(
    async (item, opts) => {
      if (!account || !key) return
      const ok = await requestGraphScopes(instance, account, TODO_SCOPES)
      if (!ok) return
      setHandoff(key, item.id, null)
      await add(item, opts)
    },
    [account, key, instance, add],
  )

  return { session, entryOf, add, connect }
}
