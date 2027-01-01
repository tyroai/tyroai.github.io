import { useEffect, useState } from "react"

export function useReleaseNotes(active) {
  const [release, setRelease] = useState(undefined)
  useEffect(() => {
    if (!active) return undefined
    let alive = true
    const signal = AbortSignal.timeout?.(8000)
    fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: "no-store", signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (alive) setRelease(data ? { ...data, fetchedAt: Date.now() } : null)
      })
      .catch(() => {
        if (alive) setRelease(null)
      })
    return () => {
      alive = false
    }
  }, [active])
  return release
}
