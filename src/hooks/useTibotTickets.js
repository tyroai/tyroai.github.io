import { useCallback, useEffect, useRef, useState } from "react"
import {
  loadMorePage,
  loadTickets,
  onTicketsRefresh,
  peekTickets,
  refreshTickets,
  ticketsFresh,
} from "@/lib/tibot/tibotApi"

const stateOf = (data) => (data ? { status: "ready", data, at: Date.now() } : { status: "loading" })

export function useTibotTickets(enabled = true) {
  const [state, setState] = useState(() => stateOf(peekTickets()))
  const [busy, setBusy] = useState(false)
  const [pages, setPages] = useState({})
  const [more, setMore] = useState({ busy: false, failed: false })
  const inFlight = useRef(false)

  const run = useCallback(async (force) => {
    setBusy(true)
    try {
      const data = await loadTickets({ force })
      setState({ status: "ready", data, at: Date.now() })
      if (force) setPages({})
    } catch (err) {
      setState((prev) =>
        prev.status === "ready" ? prev : { status: err?.kind === "denied" ? "denied" : "error" },
      )
    } finally {
      setBusy(false)
    }
  }, [])

  useEffect(() => {
    if (!enabled || ticketsFresh()) return
    run(false)
  }, [enabled, run])

  useEffect(() => {
    if (!enabled) return undefined
    return onTicketsRefresh(() => run(true))
  }, [enabled, run])

  const refresh = refreshTickets

  const loadMore = useCallback(async (view) => {
    if (inFlight.current || !view?.more?.length) return
    inFlight.current = true
    setMore({ busy: true, failed: false })
    try {
      for (const { key, after } of view.more) {
        const page = await loadMorePage(key, after)
        setPages((prev) => ({ ...prev, [key]: [...(prev[key] ?? []), page] }))
      }
      setMore({ busy: false, failed: false })
    } catch {
      setMore({ busy: false, failed: true })
    } finally {
      inFlight.current = false
    }
  }, [])

  return { ...state, busy, refresh, pages, loadMore, more }
}
