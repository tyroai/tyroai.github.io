import {
  STATUS,
  graphDelete,
  graphGet,
  graphPatch,
  graphPost,
  parseGraphDateTime,
} from "@/lib/graph"
import {
  RETRY,
  TODO_SCOPES,
  completedDayOf,
  dueDayOf,
  getPages,
  isPermanent,
  warnFailure,
} from "@/lib/todo"
import { notifyTodoChanged } from "@/lib/todoSync"


const OPEN_PAGES = 5
const FALLBACK_PAGES = 20

const enc = encodeURIComponent

const DONE_QUERIES = [
  {
    query: `?$filter=${enc("status eq 'completed'")}&$orderby=${enc("lastModifiedDateTime desc")}&$top=50`,
    pages: 4,
  },
  { query: `?$filter=${enc("status eq 'completed'")}&$top=100`, pages: 2 },
]
const DONE_CAP = 200
let doneStep = 0
let stepsExpand = true

export const stepsInline = () => stepsExpand

export function resetTodoBoardQuery() {
  doneStep = 0
  stepsExpand = true
}

export const LIST_KIND = {
  defaultList: "default",
  flaggedEmails: "flagged",
}

export function bodyText(body) {
  const raw = String(body?.content ?? "")
  if (!raw.trim()) return ""
  if (body?.contentType !== "html") return raw.replace(/\r\n/g, "\n").trim()
  const withBreaks = raw
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/\s*(p|div|li|h[1-6]|tr)\s*>/gi, "\n")
  let text
  if (typeof DOMParser !== "undefined") {
    text = new DOMParser().parseFromString(withBreaks, "text/html").body.textContent ?? ""
  } else {
    text = withBreaks
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
  }
  return text
    .replace(/\u00a0/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

export function recurrenceKind(recurrence) {
  const p = recurrence?.pattern
  if (!p?.type) return null
  if (p.interval && p.interval !== 1) return "custom"
  if (p.type === "daily") return "daily"
  if (p.type === "weekly") {
    const days = [...(p.daysOfWeek ?? [])].sort().join(",")
    if (days === "friday,monday,thursday,tuesday,wednesday") return "weekdays"
    return (p.daysOfWeek ?? []).length === 1 ? "weekly" : "custom"
  }
  if (p.type === "absoluteMonthly") return "monthly"
  if (p.type === "absoluteYearly") return "yearly"
  return "custom"
}

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]

export function recurrenceFor(kind, dueKey) {
  if (!kind || !dueKey) return null
  const [y, m, d] = dueKey.split("-").map(Number)
  const range = { type: "noEnd", startDate: dueKey }
  const weekday = WEEKDAYS[new Date(y, m - 1, d).getDay()]
  switch (kind) {
    case "daily":
      return { pattern: { type: "daily", interval: 1 }, range }
    case "weekdays":
      return {
        pattern: {
          type: "weekly",
          interval: 1,
          daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday"],
          firstDayOfWeek: "monday",
        },
        range,
      }
    case "weekly":
      return {
        pattern: { type: "weekly", interval: 1, daysOfWeek: [weekday], firstDayOfWeek: "monday" },
        range,
      }
    case "monthly":
      return { pattern: { type: "absoluteMonthly", interval: 1, dayOfMonth: d }, range }
    case "yearly":
      return { pattern: { type: "absoluteYearly", interval: 1, dayOfMonth: d, month: m }, range }
    default:
      return null
  }
}

export function toBoardTask(raw, listId) {
  if (!raw?.id) return null
  const status = raw.status ?? "notStarted"
  const done = status === "completed"
  const doneAt = done ? parseGraphDateTime(raw.completedDateTime) : null
  return {
    id: raw.id,
    listId,
    title: String(raw.title ?? ""),
    status,
    done,
    importance: raw.importance === "high" ? "high" : raw.importance === "low" ? "low" : "normal",
    dueKey: dueDayOf(raw.dueDateTime),
    doneKey: done ? completedDayOf(raw.completedDateTime) : null,
    doneAt: doneAt ? doneAt.toISOString() : null,
    createdAt: raw.createdDateTime ?? "",
    modifiedAt: raw.lastModifiedDateTime ?? "",
    note: bodyText(raw.body),
    reminderAt: raw.isReminderOn
      ? (parseGraphDateTime(raw.reminderDateTime)?.toISOString() ?? null)
      : null,
    recurrence: recurrenceKind(raw.recurrence),
    rawRecurrence: raw.recurrence ?? null,
    categories: Array.isArray(raw.categories) ? raw.categories : [],
    hasAttachments: Boolean(raw.hasAttachments),
    steps: Array.isArray(raw.checklistItems)
      ? sortSteps(raw.checklistItems.map(toStep))
      : undefined,
  }
}

export function toBoardList(raw) {
  return {
    id: raw.id,
    name: String(raw.displayName ?? ""),
    kind: LIST_KIND[raw.wellknownListName] ?? "custom",
    isOwner: raw.isOwner !== false,
    isShared: Boolean(raw.isShared),
  }
}

async function readOpen(instance, account, base, label) {
  if (stepsExpand) {
    const withSteps = await getPages(
      instance,
      account,
      `${base}?$filter=${enc("status ne 'completed'")}&$expand=checklistItems&$top=100`,
      OPEN_PAGES,
    )
    if (withSteps.status === STATUS.ready || !isPermanent(withSteps)) return withSteps
    warnFailure(`"${label}" adımlı sorgu`, withSteps)
    stepsExpand = false
  }
  let open = await getPages(
    instance,
    account,
    `${base}?$filter=${enc("status ne 'completed'")}&$top=100`,
    OPEN_PAGES,
  )
  if (isPermanent(open)) {
    warnFailure(`"${label}" süzgeçli sorgu`, open)
    open = await getPages(instance, account, base, FALLBACK_PAGES)
  }
  return open
}

async function readDone(instance, account, base, label, deep) {
  for (let step = doneStep; step < DONE_QUERIES.length; step = Math.max(step + 1, doneStep)) {
    const { query, pages } = DONE_QUERIES[step]
    const res = await getPages(instance, account, `${base}${query}`, deep ? pages : 1)
    if (res.status === STATUS.ready) return { tasks: res.data, missing: false }
    warnFailure(`"${label}" tamamlananlar`, res)
    if (!isPermanent(res)) break
    doneStep = Math.max(doneStep, step + 1)
  }
  return { tasks: [], missing: true }
}

export async function readBoardList(instance, account, list, deep = true) {
  const base = `/me/todo/lists/${enc(list.id)}/tasks`
  const label = list.displayName ?? list.id
  const open = await readOpen(instance, account, base, label)
  if (open.status !== STATUS.ready) return { failed: open }
  const done = await readDone(instance, account, base, label, deep)
  return {
    listId: list.id,
    raw: [...open.data, ...done.tasks],
    doneMissing: done.missing,
    truncated: done.tasks.length >= DONE_CAP,
  }
}


function dueValue(dueKey) {
  return dueKey ? { dateTime: `${dueKey}T00:00:00.0000000`, timeZone: "UTC" } : null
}

export function toGraphPatch(changes, task) {
  const body = {}
  if ("title" in changes) body.title = changes.title
  if ("importance" in changes) body.importance = changes.importance
  if ("done" in changes) body.status = changes.done ? "completed" : "notStarted"
  if ("dueKey" in changes) {
    body.dueDateTime = dueValue(changes.dueKey)
    if (!changes.dueKey && (task?.recurrence || "recurrence" in changes)) body.recurrence = null
  }
  if ("recurrence" in changes) {
    const dueKey = "dueKey" in changes ? changes.dueKey : task?.dueKey
    body.recurrence = changes.recurrence ? recurrenceFor(changes.recurrence, dueKey) : null
  }
  if ("note" in changes) body.body = { content: changes.note ?? "", contentType: "text" }
  if ("reminderAt" in changes) {
    if (changes.reminderAt) {
      body.isReminderOn = true
      body.reminderDateTime = {
        dateTime: new Date(changes.reminderAt).toISOString().replace("Z", ""),
        timeZone: "UTC",
      }
    } else {
      body.isReminderOn = false
      body.reminderDateTime = null
    }
  }
  return body
}

export async function createBoardTask(
  instance,
  account,
  { listId, title, dueKey, importance, note, linked },
) {
  const body = { title }
  if (importance && importance !== "normal") body.importance = importance
  if (dueKey) body.dueDateTime = dueValue(dueKey)
  if (note) body.body = { content: note, contentType: "text" }
  if (linked?.webUrl) {
    body.linkedResources = [
      {
        webUrl: linked.webUrl,
        applicationName: "Outlook",
        displayName: linked.displayName || title,
      },
    ]
  }
  const res = await graphPost(instance, account, {
    path: `/me/todo/lists/${enc(listId)}/tasks`,
    scopes: TODO_SCOPES,
    retry: RETRY,
    body,
  })
  if (res.status !== STATUS.ready) return res
  return { status: STATUS.ready, task: toBoardTask(res.data, listId) }
}

export async function updateBoardTask(instance, account, { listId, taskId, changes, task }) {
  const res = await graphPatch(instance, account, {
    path: `/me/todo/lists/${enc(listId)}/tasks/${enc(taskId)}`,
    scopes: TODO_SCOPES,
    retry: RETRY,
    body: toGraphPatch(changes, task),
  })
  if (res.status !== STATUS.ready) return res
  return { status: STATUS.ready, task: res.data ? toBoardTask(res.data, listId) : null }
}

export function deleteBoardTask(instance, account, { listId, taskId }) {
  return graphDelete(instance, account, {
    path: `/me/todo/lists/${enc(listId)}/tasks/${enc(taskId)}`,
    scopes: TODO_SCOPES,
    retry: RETRY,
  })
}


const toStep = (s) => ({
  id: s.id,
  title: String(s.displayName ?? ""),
  done: Boolean(s.isChecked),
  createdAt: s.createdDateTime ?? "",
})

function sortSteps(steps) {
  return steps.sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0))
}

export async function fetchSteps(instance, account, { listId, taskId }) {
  const res = await getPages(
    instance,
    account,
    `/me/todo/lists/${enc(listId)}/tasks/${enc(taskId)}/checklistItems`,
    3,
  )
  if (res.status !== STATUS.ready) return res
  const steps = sortSteps(res.data.map(toStep))
  return { status: STATUS.ready, steps }
}

export async function addStep(instance, account, { listId, taskId, title }) {
  const res = await graphPost(instance, account, {
    path: `/me/todo/lists/${enc(listId)}/tasks/${enc(taskId)}/checklistItems`,
    scopes: TODO_SCOPES,
    retry: RETRY,
    body: { displayName: title },
  })
  if (res.status !== STATUS.ready) return res
  return { status: STATUS.ready, step: toStep(res.data) }
}

export function updateStep(instance, account, { listId, taskId, stepId, changes }) {
  const body = {}
  if ("done" in changes) body.isChecked = changes.done
  if ("title" in changes) body.displayName = changes.title
  return graphPatch(instance, account, {
    path: `/me/todo/lists/${enc(listId)}/tasks/${enc(taskId)}/checklistItems/${enc(stepId)}`,
    scopes: TODO_SCOPES,
    retry: RETRY,
    body,
  })
}

export function deleteStep(instance, account, { listId, taskId, stepId }) {
  return graphDelete(instance, account, {
    path: `/me/todo/lists/${enc(listId)}/tasks/${enc(taskId)}/checklistItems/${enc(stepId)}`,
    scopes: TODO_SCOPES,
    retry: RETRY,
  })
}

export async function fetchLinks(instance, account, { listId, taskId }) {
  const res = await graphGet(instance, account, {
    path: `/me/todo/lists/${enc(listId)}/tasks/${enc(taskId)}/linkedResources`,
    scopes: TODO_SCOPES,
    retry: RETRY,
  })
  if (res.status !== STATUS.ready) return res
  const links = (res.data?.value ?? [])
    .filter((l) => /^https?:\/\//i.test(String(l.webUrl ?? "")))
    .map((l) => ({
      id: l.id,
      url: l.webUrl,
      app: l.applicationName ?? "",
      title: l.displayName ?? "",
    }))
  return { status: STATUS.ready, links }
}


export async function createBoardList(instance, account, { name }) {
  const res = await graphPost(instance, account, {
    path: "/me/todo/lists",
    scopes: TODO_SCOPES,
    retry: RETRY,
    body: { displayName: name },
  })
  if (res.status !== STATUS.ready) return res
  return { status: STATUS.ready, list: toBoardList(res.data) }
}

export function renameBoardList(instance, account, { listId, name }) {
  return graphPatch(instance, account, {
    path: `/me/todo/lists/${enc(listId)}`,
    scopes: TODO_SCOPES,
    retry: RETRY,
    body: { displayName: name },
  })
}

export function deleteBoardList(instance, account, { listId }) {
  return graphDelete(instance, account, {
    path: `/me/todo/lists/${enc(listId)}`,
    scopes: TODO_SCOPES,
    retry: RETRY,
  })
}


export async function createTaskFromMail(instance, account, { title, note, webUrl, important }) {
  const lists = await getPages(instance, account, "/me/todo/lists", 3)
  if (lists.status !== STATUS.ready) return lists
  const def = lists.data.find((l) => l.wellknownListName === "defaultList") ?? lists.data[0]
  if (!def) return { status: STATUS.error }
  const res = await createBoardTask(instance, account, {
    listId: def.id,
    title,
    importance: important ? "high" : "normal",
    note,
    linked: webUrl ? { webUrl, displayName: title } : null,
  })
  if (res.status === STATUS.ready) notifyTodoChanged("mail")
  return res.status === STATUS.ready ? { ...res, listName: def.displayName ?? "" } : res
}
