
export interface FocusTask {
  id: string
  listId: string
  title: string
  done: boolean
  dueKey: string
  overdue: boolean
  created: string
  pending?: boolean
  uiKey?: string
}

export interface BoardTaskLike {
  id: string
  listId: string
  title?: string
  createdAt?: string
}

export function adoptTask(
  list: readonly FocusTask[],
  task: BoardTaskLike,
  today: string,
): readonly FocusTask[] {
  if (!task?.id || list.some((x) => x.id === task.id)) return list
  const row: FocusTask = {
    id: task.id,
    listId: task.listId,
    title: String(task.title ?? ""),
    done: false,
    dueKey: today,
    overdue: false,
    created: task.createdAt ?? "",
  }
  const firstDone = list.findIndex((x) => x.done)
  return firstDone < 0
    ? [...list, row]
    : [...list.slice(0, firstDone), row, ...list.slice(firstDone)]
}

export function shownOrder<T extends { id: string; done: boolean }>(
  list: readonly T[],
  settling: ReadonlySet<string>,
): T[] {
  const open = (x: T) => !x.done || settling.has(x.id)
  return [...list.filter(open), ...list.filter((x) => !open(x))]
}

export const rowKey = (task: { id: string; uiKey?: string }): string => task.uiKey ?? task.id

export function keepKeys<T extends { id: string; uiKey?: string }>(
  prev: readonly T[],
  next: readonly T[],
): readonly T[] {
  const keys = new Map<string, string>()
  for (const x of prev) if (x.uiKey) keys.set(x.id, x.uiKey)
  if (!keys.size) return next
  return next.map((x) => (keys.has(x.id) && !x.uiKey ? { ...x, uiKey: keys.get(x.id) } : x))
}
