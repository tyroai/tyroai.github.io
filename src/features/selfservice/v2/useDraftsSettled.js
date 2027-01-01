import { useEffect, useState } from "react"

export function useDraftsSettled(v2, ms = 4000) {
  const loading = v2?.drafts?.status === "loading"
  const [late, setLate] = useState(false)
  useEffect(() => {
    if (!loading) return undefined
    const id = setTimeout(() => setLate(true), ms)
    return () => clearTimeout(id)
  }, [loading, ms])
  return !loading || late
}
