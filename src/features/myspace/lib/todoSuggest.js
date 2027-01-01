export function suggestTasks(tasks, today, exclude = new Set()) {
  return (tasks ?? [])
    .filter((x) => !x.done && !exclude.has(x.id) && (!x.dueKey || x.dueKey > today))
    .sort((a, b) => {
      const star = (b.importance === "high") - (a.importance === "high")
      if (star) return star
      return (a.dueKey ?? "9999") < (b.dueKey ?? "9999") ? -1 : 1
    })
}

export const suggestCount = (open) => (open >= 5 ? 0 : open >= 3 ? 2 : 3)
