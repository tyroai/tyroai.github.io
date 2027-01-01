import { useEffect, useState } from "react"

export const EAGER_POSTS = 6
const STEP = 4

export function useProgressiveCount(total) {
  const [count, setCount] = useState(EAGER_POSTS)
  useEffect(() => {
    if (count >= total) return undefined
    const idle = window.requestIdleCallback ?? ((fn) => window.setTimeout(fn, 50))
    const cancel = window.cancelIdleCallback ?? window.clearTimeout
    const id = idle(() => setCount((n) => n + STEP), { timeout: 500 })
    return () => cancel(id)
  }, [count, total])
  return Math.min(count, total)
}
