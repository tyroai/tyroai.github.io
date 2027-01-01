import { useCallback, useEffect, useState } from "react"
import { fetchFocusTasks } from "@/lib/todoScan"
import { useMsal } from "@azure/msal-react"
import { useLocale } from "@/hooks/useLocale"
import { STATUS, requestGraphScopes } from "@/lib/graph"
import { isMsalConfigured } from "@/lib/msal"
import {
  MAX_TASKS,
  MAX_TITLE,
  addTask,
  removeTask,
  toggleTask,
  useMySpaceTasks,
} from "@/lib/myspaceTasks"
import { notify } from "@/lib/notify"
import { failToast } from "@/lib/todoToast"
import {
  TODO_SCOPES,
  clearFocusTaskDue,
  createFocusTask,
  localDayKey,
  setFocusTaskDone,
} from "@/lib/todo"
import { adoptTask, keepKeys } from "@/lib/focusAdopt"
import { notifyTodoChanged, onTodoChanged } from "@/lib/todoSync"
import { useTodoChangeRefresh } from "@/hooks/useTodoChangeRefresh"
import { worstFocus } from "@/dev/worstCase/home"
import { focusSnapshot, keepStale, saveFocusSnapshot } from "@/lib/homeSnapshots"
import { onSessionClear } from "@/lib/sessionCache"
import { onWake } from "@/lib/sleepMode"


let cache = null
let migrating = null
const FRESH_MS = 15 * 60_000
const watchers = new Set()
const tellWatchers = () => {
  for (const fn of watchers) fn()
}
function setCache(next) {
  cache = next
  if (next) {
    const { key: owner, day, tasks, defaultListId, skipped, detail } = next
    saveFocusSnapshot(owner, { day, tasks, defaultListId, skipped, detail })
  }
  tellWatchers()
}

export const peekFocusTasks = () => cache
export function watchFocusTasks(fn) {
  watchers.add(fn)
  return () => watchers.delete(fn)
}

export function clearTodoCache() {
  setCache(null)
  migrating = null
}
onSessionClear(clearTodoCache)

onTodoChanged((source) => {
  if (source !== "focus") setCache(null)
})

function accountOf(instance, key) {
  if (!key) return null
  return instance.getAllAccounts().find((a) => a.homeAccountId === key) ?? null
}

let tempSeq = 0

export function useFocusTasks() {
  const { t } = useLocale()
  const { instance, accounts } = useMsal()
  const key = isMsalConfigured ? (accounts[0]?.homeAccountId ?? null) : null
  const local = useMySpaceTasks()
  const [nonce, setNonce] = useState(0)
  const bump = useCallback(() => setNonce((n) => n + 1), [])
  const [state, setState] = useState(() => {
    const today = localDayKey()
    if (key && (!cache || cache.key !== key)) {
      const snap = focusSnapshot(key, today)
      if (snap) cache = { ...snap, key, at: 0 }
    }
    return cache && cache.key === key && cache.day === today
      ? {
          key,
          status: "ready",
          stale: cache.at === 0,
          tasks: cache.tasks,
          defaultListId: cache.defaultListId,
          skipped: cache.skipped,
          detail: cache.detail,
        }
      : { key, status: "loading", tasks: [], defaultListId: null }
  })

  useEffect(() => {
    if (!key) return undefined
    const today = localDayKey()
    if (
      nonce === 0 &&
      cache?.key === key &&
      cache.day === today &&
      Date.now() - cache.at < FRESH_MS
    ) {
      const hit = cache
      setState((s) =>
        s.key === key && s.status === "ready" && !s.stale
          ? s
          : {
              key,
              status: "ready",
              tasks: hit.tasks,
              defaultListId: hit.defaultListId,
              skipped: hit.skipped,
              detail: hit.detail,
            },
      )
      return undefined
    }
    let cancelled = false
    const account = accountOf(instance, key)
    fetchFocusTasks(instance, account, today).then(async (res) => {
      if (cancelled) return
      if (res.status !== STATUS.ready) {
        const failed = {
          key,
          status: res.status === STATUS.error ? "error" : "denied",
          tasks: [],
          defaultListId: null,
          detail: res.detail ?? "",
        }
        setState((s) => (s.key === key ? keepStale(s, failed, (p) => p.tasks.length > 0) : failed))
        return
      }
      const { tasks, defaultListId, skipped = 0, detail = "" } = res
      setCache(
        skipped ? null : { key, day: today, tasks, defaultListId, skipped, detail, at: Date.now() },
      )
      if (skipped && !focusSnapshot(key, today))
        saveFocusSnapshot(key, { day: today, tasks, defaultListId, skipped, detail })
      setState((s) => ({
        key,
        status: "ready",
        tasks: s.key === key ? keepKeys(s.tasks, tasks) : tasks,
        defaultListId,
        skipped,
        detail,
      }))
    })
    return () => {
      cancelled = true
    }
  }, [key, nonce, instance])

  useTodoChangeRefresh("focus", bump, 850)

  useEffect(() => {
    if (!key) return undefined
    const onVisible = () => {
      if (document.hidden) return
      if (
        !cache ||
        cache.key !== key ||
        Date.now() - cache.at > FRESH_MS ||
        cache.day !== localDayKey()
      ) {
        setNonce((n) => n + 1)
      }
    }
    return onWake(onVisible)
  }, [key])

  const current =
    state.key === key
      ? state
      : { key, status: key ? "loading" : "local", tasks: [], defaultListId: null }
  const mode = !key || current.status === "denied" ? "local" : "todo"
  const ready = mode === "todo" && current.status === "ready"

  useEffect(() => {
    if (!ready || !local.length || !current.defaultListId || migrating) return
    const account = accountOf(instance, key)
    const listId = current.defaultListId
    const today = localDayKey()
    const items = [...local]
    const norm = (x) =>
      String(x ?? "")
        .trim()
        .replace(/\s+/g, " ")
        .toLocaleLowerCase("tr")
    const existing = new Set(current.tasks.map((x) => norm(x.title)))
    migrating = (async () => {
      let moved = 0
      for (const item of items) {
        if (!existing.has(norm(item.title))) {
          const res = await createFocusTask(instance, account, {
            listId,
            title: item.title,
            today,
            done: item.done,
          })
          if (res.status !== STATUS.ready) break
          existing.add(norm(item.title))
        }
        removeTask(item.id)
        moved += 1
      }
      return moved
    })()
    migrating
      .then((moved) => {
        if (moved > 0) {
          notifyTodoChanged("focus")
          notify.success(t("myspace.todo.migrated", { n: moved }))
          setNonce((n) => n + 1)
        }
      })
      .finally(() => {
        migrating = null
      })
  }, [ready, local, current.defaultListId, current.tasks, instance, key, t])

  const patchTasks = useCallback(
    (fn) => {
      setState((s) => {
        if (s.key !== key || s.status !== "ready") return s
        const tasks = fn(s.tasks)
        if (cache && cache.key === key) {
          cache = { ...cache, tasks }
          queueMicrotask(tellWatchers)
        }
        return { ...s, tasks }
      })
    },
    [key],
  )

  const fail = useCallback((res) => failToast(t, res, "myspace.todo.saveFailed"), [t])

  const add = useCallback(
    (title) => {
      if (mode === "local") return addTask(title)
      const clean = String(title ?? "")
        .trim()
        .slice(0, MAX_TITLE)
      if (!clean || !ready || !current.defaultListId) return false
      const today = localDayKey()
      const temp = {
        id: `tmp-${Date.now().toString(36)}-${++tempSeq}`,
        listId: current.defaultListId,
        title: clean,
        done: false,
        dueKey: today,
        overdue: false,
        created: new Date().toISOString(),
        pending: true,
      }
      patchTasks((list) => [...list, temp])
      createFocusTask(instance, accountOf(instance, key), {
        listId: current.defaultListId,
        title: clean,
        today,
      }).then((res) => {
        if (res.status === STATUS.ready) {
          patchTasks((list) =>
            list.map((x) => (x.id === temp.id ? { ...res.task, uiKey: temp.id } : x)),
          )
          notifyTodoChanged("focus")
        } else {
          patchTasks((list) => list.filter((x) => x.id !== temp.id))
          fail(res)
        }
      })
      return true
    },
    [mode, ready, current.defaultListId, patchTasks, instance, key, fail],
  )

  const toggle = useCallback(
    (id) => {
      if (mode === "local") return toggleTask(id)
      const task = current.tasks.find((x) => x.id === id)
      if (!task || task.pending) return
      const today = localDayKey()
      const flip = (x) =>
        x.id === id
          ? {
              ...x,
              done: !x.done,
              doneOn: !x.done ? today : undefined,
              overdue: x.done ? x.dueKey < today : false,
            }
          : x
      patchTasks((list) => list.map(flip))
      setFocusTaskDone(instance, accountOf(instance, key), {
        listId: task.listId,
        taskId: id,
        done: !task.done,
      }).then((res) => {
        if (res.status !== STATUS.ready) {
          patchTasks((list) => list.map((x) => (x.id === id ? task : x)))
          fail(res)
        } else notifyTodoChanged("focus")
      })
    },
    [mode, current.tasks, patchTasks, instance, key, fail],
  )

  const remove = useCallback(
    (id) => {
      if (mode === "local") return removeTask(id)
      const index = current.tasks.findIndex((x) => x.id === id)
      const task = current.tasks[index]
      if (!task || task.pending) return
      patchTasks((list) => list.filter((x) => x.id !== id))
      clearFocusTaskDue(instance, accountOf(instance, key), {
        listId: task.listId,
        taskId: id,
      }).then((res) => {
        if (res.status !== STATUS.ready) {
          patchTasks((list) => {
            const next = [...list]
            next.splice(Math.min(index, next.length), 0, task)
            return next
          })
          fail(res)
        } else notifyTodoChanged("focus")
      })
    },
    [mode, current.tasks, patchTasks, instance, key, fail],
  )

  const adopt = useCallback(
    (task) => patchTasks((list) => adoptTask(list, task, localDayKey())),
    [patchTasks],
  )
  const release = useCallback(
    (id) => patchTasks((list) => list.filter((x) => x.id !== id)),
    [patchTasks],
  )

  const connect = useCallback(async () => {
    const ok = await requestGraphScopes(instance, accountOf(instance, key), TODO_SCOPES)
    if (ok) setNonce((n) => n + 1)
    else failToast(t, null, "myspace.todo.connectFailed")
  }, [instance, key, t])

  const retry = useCallback(() => setNonce((n) => n + 1), [])

  const worst = import.meta.env.DEV ? worstFocus(() => setNonce((n) => n + 1)) : null
  if (worst) return worst
  const tasks = mode === "local" ? local : current.tasks
  return {
    mode,
    status: mode === "local" ? "ready" : current.status,
    loading: mode === "todo" && current.status === "loading",
    tasks,
    canConnect: Boolean(key) && current.status === "denied",
    skipped: mode === "todo" ? (current.skipped ?? 0) : 0,
    detail: mode === "todo" ? (current.detail ?? "") : "",
    connectDetail: current.status === "denied" ? (current.detail ?? "") : "",
    full: mode === "local" && tasks.length >= MAX_TASKS,
    add,
    toggle,
    remove,
    adopt,
    release,
    connect,
    retry,
  }
}
