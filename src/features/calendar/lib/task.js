import { dayKey } from "./range"


export const MAX_STEPS = 20
export const STEP_MAX_LENGTH = 255

export function initialTask(target) {
  const init = target.initial ?? {}
  return {
    title: init.title ?? "",
    listId: init.listId ?? null,
    dueKey: init.dueKey !== undefined ? init.dueKey : dayKey(target.day),
    steps: [],
    note: init.note ?? "",
    important: Boolean(init.important),
  }
}

export const taskErrors = (v) => ({ title: v.title.trim() ? null : "need" })

export function taskArgs(v, defaultListId) {
  return {
    title: v.title.trim(),
    listId: v.listId ?? defaultListId,
    dueKey: v.dueKey || null,
    importance: v.important ? "high" : "normal",
    note: v.note.trim(),
  }
}

export function stepTitles(steps) {
  return steps
    .map((s) => s.title.trim().slice(0, STEP_MAX_LENGTH))
    .filter(Boolean)
    .slice(0, MAX_STEPS)
}

export const newStep = (id, title = "") => ({ id, title })

export function insertStepAfter(steps, after, step) {
  const at = steps.findIndex((s) => s.id === after)
  return at < 0 ? [...steps, step] : [...steps.slice(0, at + 1), step, ...steps.slice(at + 1)]
}

export const renameStep = (steps, id, title) =>
  steps.map((s) => (s.id === id ? { ...s, title } : s))

export const dropStep = (steps, id) => steps.filter((s) => s.id !== id)

export async function createStepsInOrder(create, titles, from = 0) {
  const created = []
  for (let i = from; i < titles.length; i += 1) {
    const step = await Promise.resolve()
      .then(() => create(titles[i]))
      .catch(() => null)
    if (!step) return { created, failedAt: i }
    created.push(step)
  }
  return { created, failedAt: null }
}
