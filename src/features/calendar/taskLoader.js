export const loadTask = () => import("./task/TaskDialog")

export const preloadTask = () => {
  loadTask().catch(() => {})
}
