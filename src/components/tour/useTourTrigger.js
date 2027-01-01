import { useCallback, useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { resolveTargets } from "./tourGeometry"
import { POLL_MS, waitBeforeStart } from "./tourStart"
import { markSeen, pendingSteps, tourState } from "./tourStore"

const START_DELAY_MS = 1200
const REPLAY_DELAY_MS = 400
const REPLAY_TRIES = 10

let active = null
export const claimTour = (id) => (active && active !== id ? false : ((active = id), true))
export const releaseTour = (id) => {
  if (active === id) active = null
}

const dialogOpen = () => Boolean(document.querySelector('[role="dialog"][data-state="open"]'))

const visibleSteps = (steps) => steps.filter((step) => resolveTargets(step).length > 0)

export function useTourTrigger(id, def, { when = true, page = false, insideDialog = false } = {}) {
  const [params, setParams] = useSearchParams()
  const asked = params.get("tour")
  const replay = asked === id || (page && asked === "1")
  const [run, setRun] = useState(null)
  const [replaying, setReplaying] = useState(false)

  useEffect(() => {
    if (!when || replay || replaying || !def) return undefined
    const { writable, off, seen } = tourState()
    if (!writable || off) return undefined
    const pending = pendingSteps(def, Number(seen[id]) || 0)
    if (!pending) {
      if ((Number(seen[id]) || 0) < def.version) markSeen(id, def.version)
      return undefined
    }
    let timer
    let tries = 0
    let last = -1
    const attempt = () => {
      if ((!insideDialog && dialogOpen()) || !claimTour(id)) {
        timer = setTimeout(attempt, POLL_MS)
        return
      }
      const steps = visibleSteps(pending.steps)
      const wait = waitBeforeStart(steps, pending.steps, last)
      last = steps.length
      if (wait && tries < REPLAY_TRIES) {
        releaseTour(id)
        tries += 1
        timer = setTimeout(attempt, wait)
        return
      }
      if (!steps.length) {
        releaseTour(id)
        return
      }
      markSeen(id, def.version)
      setRun({ ...pending, steps, replay: false })
    }
    timer = setTimeout(attempt, def.delay ?? START_DELAY_MS)
    return () => clearTimeout(timer)
  }, [id, def, when, replay, replaying, insideDialog])

  useEffect(() => {
    if (!replay || !when || !def) return
    setParams(
      (p) => {
        const next = new URLSearchParams(p)
        next.delete("tour")
        return next
      },
      { replace: true },
    )
    setReplaying(true)
  }, [replay, when, def, setParams])

  useEffect(() => {
    if (!replaying || !when) return undefined
    let tries = 0
    let timer
    let last = -1
    const attempt = () => {
      const steps = visibleSteps(def.steps)
      const wait = waitBeforeStart(steps, def.steps, last)
      last = steps.length
      if (wait && tries < REPLAY_TRIES) {
        tries += 1
        timer = setTimeout(attempt, wait)
        return
      }
      setReplaying(false)
      if (!steps.length || !claimTour(id)) return
      markSeen(id, def.version)
      setRun({ steps, delta: false, replay: true })
    }
    timer = setTimeout(attempt, REPLAY_DELAY_MS)
    return () => clearTimeout(timer)
  }, [replaying, when, id, def])

  const close = useCallback(() => {
    releaseTour(id)
    setRun(null)
  }, [id])
  return [run, close]
}
