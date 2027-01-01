import { useEffect, useState } from "react"
import { STATUS } from "@/lib/graph"

const GRACE_MS = 1500

export function useAgendaHold({ active, status, importantStatus }) {
  const [graceOver, setGraceOver] = useState(false)
  const waiting = active && status === STATUS.ready && importantStatus === "loading"
  useEffect(() => {
    if (!waiting) return undefined
    const id = setTimeout(() => setGraceOver(true), GRACE_MS)
    return () => clearTimeout(id)
  }, [waiting])
  return waiting && !graceOver
}
