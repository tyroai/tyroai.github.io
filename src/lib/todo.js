import { STATUS, graphGet, graphPatch, graphPost, parseGraphDateTime } from "@/lib/graph"
import { resultCause } from "@/lib/errorCause"


export const TODO_SCOPES = ["Tasks.ReadWrite"]

export const LIST_CONCURRENCY = 2
export const RETRY = 2
const TRANSIENT_HTTP = new Set([429, 502, 503, 504])

export function localDayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function dueDayOf(value) {
  const raw = value?.dateTime
  return typeof raw === "string" && /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : null
}

export function completedDayOf(value) {
  const d = parseGraphDateTime(value)
  return d ? localDayKey(d) : null
}

const enc = encodeURIComponent

export async function getPages(instance, account, path, pages) {
  const out = []
  let next = path
  for (let i = 0; next && i < pages; i += 1) {
    const res = await graphGet(instance, account, { path: next, scopes: TODO_SCOPES, retry: RETRY })
    if (res.status !== STATUS.ready) return res
    out.push(...(res.data?.value ?? []))
    next = res.data?.["@odata.nextLink"] ?? null
  }
  if (next) console.warn(`[todo] ${path.split("?")[0]}: ${pages} sayfadan fazlası okunmadı`)
  return { status: STATUS.ready, data: out }
}

export const describeFailure = resultCause

export const isPermanent = (res) =>
  res.status === STATUS.error && res.httpStatus && !TRANSIENT_HTTP.has(res.httpStatus)

export function warnFailure(what, res) {
  console.warn(
    `[todo] ${what}: ${describeFailure(res)}`,
    res?.httpStatus && res?.error ? res.error : "",
  )
}

export async function mapPool(items, limit, fn) {
  const out = new Array(items.length)
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const i = next
      next += 1
      out[i] = await fn(items[i], i)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return out
}

export function toFocusTask(task, listId, today) {
  if (!task?.id) return null
  const dueKey = dueDayOf(task.dueDateTime)
  if (!dueKey || dueKey > today) return null
  const done = task.status === "completed"
  if (done && completedDayOf(task.completedDateTime) !== today) return null
  return {
    id: task.id,
    listId,
    title: String(task.title ?? ""),
    done,
    doneOn: done ? today : undefined,
    dueKey,
    overdue: !done && dueKey < today,
    created: task.createdDateTime ?? "",
  }
}

export function focusOrder(a, b) {
  if (a.done !== b.done) return a.done ? 1 : -1
  if (a.dueKey !== b.dueKey) return a.dueKey < b.dueKey ? -1 : 1
  return a.created < b.created ? -1 : a.created > b.created ? 1 : 0
}

export async function createFocusTask(
  instance,
  account,
  { listId, title, today = localDayKey(), done = false },
) {
  const res = await graphPost(instance, account, {
    path: `/me/todo/lists/${enc(listId)}/tasks`,
    scopes: TODO_SCOPES,
    retry: RETRY,
    body: {
      title,
      dueDateTime: { dateTime: `${today}T00:00:00.0000000`, timeZone: "UTC" },
      ...(done ? { status: "completed" } : {}),
    },
  })
  if (res.status !== STATUS.ready) return res
  return {
    status: STATUS.ready,
    task: toFocusTask(res.data, listId, today) ?? {
      id: res.data?.id,
      listId,
      title,
      done,
      doneOn: done ? today : undefined,
      dueKey: today,
      overdue: false,
      created: res.data?.createdDateTime ?? "",
    },
  }
}

export function setFocusTaskDone(instance, account, { listId, taskId, done }) {
  return graphPatch(instance, account, {
    path: `/me/todo/lists/${enc(listId)}/tasks/${enc(taskId)}`,
    scopes: TODO_SCOPES,
    retry: RETRY,
    body: { status: done ? "completed" : "notStarted" },
  })
}

export function clearFocusTaskDue(instance, account, { listId, taskId }) {
  return graphPatch(instance, account, {
    path: `/me/todo/lists/${enc(listId)}/tasks/${enc(taskId)}`,
    scopes: TODO_SCOPES,
    retry: RETRY,
    body: { dueDateTime: null },
  })
}
