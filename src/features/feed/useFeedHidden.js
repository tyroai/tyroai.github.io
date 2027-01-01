import { FEED_SOURCES } from "@/lib/feedPolicy"
import { useCallback, useState } from "react"
import { useIsMobile } from "@/hooks/use-mobile"
import { MARK_KINDS, RAIL_SECTIONS, railKey } from "./rail/railModel"

const KEY = "tyro-feed-hidden-v1"
const STAMP = "v3"
const DEFAULT_HIDDEN = []
const NONE = new Set(DEFAULT_HIDDEN)

export function parseHidden(raw) {
  try {
    const list = JSON.parse(raw)
    if (!Array.isArray(list)) return new Set(DEFAULT_HIDDEN)
    const set = new Set(list.filter((x) => typeof x === "string" && !/^v\d+$/.test(x)))
    if (set.delete("personal")) {
      set.add("flagged")
      set.add("high")
    }
    if (!list.includes(STAMP)) set.delete("pinned")
    return set
  } catch {
    return new Set(DEFAULT_HIDDEN)
  }
}

function read() {
  try {
    return parseHidden(localStorage.getItem(KEY))
  } catch {
    return new Set(DEFAULT_HIDDEN)
  }
}

export function useFeedHidden() {
  const phone = useIsMobile()
  const [hidden, setHidden] = useState(read)
  const save = useCallback((next) => {
    setHidden(next)
    try {
      localStorage.setItem(KEY, JSON.stringify([...next, STAMP]))
    } catch {
    }
  }, [])
  const toggle = useCallback(
    (id) => {
      const next = new Set(hidden)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      save(next)
    },
    [hidden, save],
  )
  const reset = useCallback(() => save(new Set()), [save])
  return { hidden: phone ? NONE : hidden, toggle, reset }
}

export const hiddenCount = (hidden, { rail = true } = {}) =>
  [
    ...MARK_KINDS,
    ...FEED_SOURCES.map((s) => s.tag),
    ...(rail ? RAIL_SECTIONS.map(railKey) : []),
  ].filter((id) => hidden.has(id)).length
