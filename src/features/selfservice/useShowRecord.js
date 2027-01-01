import { useEffect, useRef, useState } from "react"
import { afterBackSettles } from "@/hooks/useBackToClose"

export function useShowRecord({ data, arrived, find, open }) {
  const [next, setNext] = useState(null)
  const openRef = useRef(open)
  useEffect(() => {
    openRef.current = open
  })

  const request = (kind, result, pending) => {
    const number = result.number ?? null
    const preview = result.preview && {
      ...result.preview,
      id: number ?? `new-${kind}`,
      number,
      ...(result.draft
        ? { status: "Draft", statusKind: "draft" }
        : kind === "expense"
          ? { status: pending, statusKind: "pending" }
          : { statusKind: "none" }),
    }
    setNext({ kind, number, preview })
  }

  const target =
    !next || !data
      ? null
      : ((next.number ? find(data, next.kind, next.number) : null) ??
        (arrived?.kind === next.kind ? arrived : null))

  useEffect(() => {
    if (!target) return undefined
    let live = true
    afterBackSettles(() => {
      if (!live) return
      setNext(null)
      openRef.current(target)
    })
    return () => {
      live = false
    }
  }, [target])

  return { request, target, preview: next?.preview ?? null, clear: () => setNext(null) }
}
