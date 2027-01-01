import { useEffect, useId } from "react"
import { onTodoChanged } from "@/lib/todoSync"

export function useTodoChangeRefresh(self, reload, delay) {
  useEffect(() => {
    let timer = null
    const off = onTodoChanged((source) => {
      if (source === self) return
      clearTimeout(timer)
      timer = setTimeout(reload, delay)
    })
    return () => {
      clearTimeout(timer)
      off()
    }
  }, [self, reload, delay])
}

export function useOwnTodoSource(prefix, reload, delay) {
  const self = `${prefix}:${useId()}`
  useTodoChangeRefresh(self, reload, delay)
  return self
}
