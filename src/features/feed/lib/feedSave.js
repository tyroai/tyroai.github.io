import { STATUS } from "@/lib/graph"
import { createTaskFromMail, deleteBoardTask } from "@/lib/todoBoard"
import { notifyTodoChanged } from "@/lib/todoSync"

export async function saveTask(instance, account, { title, note, webUrl }) {
  const res = await createTaskFromMail(instance, account, { title, note, webUrl, important: false })
  if (res.status !== STATUS.ready) return { status: res.status, detail: res.detail }
  return {
    status: STATUS.ready,
    taskId: res.task?.id ?? null,
    listId: res.task?.listId ?? null,
    listName: res.listName ?? "",
  }
}

export async function removeTask(instance, account, { listId, taskId }) {
  if (!listId || !taskId) return { status: STATUS.ready }
  const res = await deleteBoardTask(instance, account, { listId, taskId })
  if (res.status === STATUS.ready) notifyTodoChanged("mail")
  return { status: res.status, detail: res.detail }
}
