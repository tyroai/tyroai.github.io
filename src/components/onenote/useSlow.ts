import { useEffect, useState } from "react"

export function useSlow(ms = 4000): boolean {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setSlow(true), ms)
    return () => clearTimeout(id)
  }, [ms])
  return slow
}
