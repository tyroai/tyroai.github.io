import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useIsAuthenticated } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { errorCause } from "@/lib/errorCause"
import { applyDefaultOrder } from "@/lib/displayOrder"
import * as dv from "@/lib/dataverse"
import { mergeServerData } from "@/lib/catalogMerge"
import { CONFIG_CACHE_KEY } from "@/lib/configCache"

const STORAGE_KEY = CONFIG_CACHE_KEY
const EMPTY = { agents: [], aiApps: [], businessApps: [] }

const shown = (list) => list.filter((x) => x.isActive !== false)

const SORT_STEP = 10

export const ConfigContext = createContext(null)

function makeId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID()
  return "id-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

function readCache() {
  if (typeof window === "undefined") return EMPTY
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY
    const parsed = JSON.parse(raw)
    const list = (x) => (Array.isArray(x) ? x : [])
    return {
      agents: list(parsed.agents),
      aiApps: list(parsed.aiApps),
      businessApps: list(parsed.businessApps),
    }
  } catch {
    return EMPTY
  }
}

function writeCache(state) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        agents: state.agents,
        aiApps: state.aiApps,
        businessApps: state.businessApps,
      }),
    )
  } catch {
  }
}

export function ConfigProvider({ children }) {
  const [state, setState] = useState(readCache)
  const stateRef = useRef(state)
  const [status, setStatus] = useState({ loading: false, error: null, source: "local" })
  const isAuthed = useIsAuthenticated()
  const useDataverse = isMsalConfigured && isAuthed


  useEffect(() => {
    if (!useDataverse) return
    let cancelled = false
    setStatus((s) => ({ ...s, loading: true, error: null }))
    dv.fetchAllItems()
      .then((data) => {
        if (cancelled) return
        setState((prev) => mergeServerData(prev, data))
        setStatus({ loading: false, error: null, source: "dataverse" })
      })
      .catch((err) => {
        if (cancelled) return
        console.warn("[Dataverse] fetch failed, using cached catalog:", err.message)
        setStatus({
          loading: false,
          error: {
            code: err.code ?? null,
            message: err.message,
            detail: errorCause("dataverse", err),
          },
          source: "local",
        })
      })
    return () => {
      cancelled = true
    }
  }, [useDataverse])

  useEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    writeCache(state)
  }, [state])

  const upsert = useCallback(
    async (collection, item) => {
      const id = item.id || makeId()
      const next = { ...item, id }
      if (!item.id && !Number.isFinite(next.sortOrder)) {
        const existing = (stateRef.current[collection] ?? [])
          .map((x) => x.sortOrder)
          .filter(Number.isFinite)
        next.sortOrder = (existing.length ? Math.max(...existing) : -SORT_STEP) + SORT_STEP
      }
      setState((prev) => {
        const list = prev[collection]
        const idx = list.findIndex((x) => x.id === id)
        const updated = idx >= 0 ? list.map((x, i) => (i === idx ? next : x)) : [...list, next]
        return { ...prev, [collection]: updated }
      })
      if (!useDataverse) return next
      try {
        const saved = dv.isGuid(item.id)
          ? await dv.updateItem(collection, next)
          : await dv.createItem(collection, next)
        if (saved.id && saved.id !== id) {
          setState((prev) => ({
            ...prev,
            [collection]: prev[collection].map((x) => (x.id === id ? saved : x)),
          }))
        }
        return saved
      } catch (err) {
        console.warn("[Dataverse] upsert failed:", err.message)
        setStatus((s) => ({ ...s, error: err.message }))
        throw err
      }
    },
    [useDataverse],
  )

  const remove = useCallback(
    async (collection, id) => {
      setState((prev) => ({
        ...prev,
        [collection]: prev[collection].filter((x) => x.id !== id),
      }))
      if (!useDataverse || !dv.isGuid(id)) return
      try {
        await dv.deleteItem(id)
      } catch (err) {
        console.warn("[Dataverse] delete failed:", err.message)
        setStatus((s) => ({ ...s, error: err.message }))
        throw err
      }
    },
    [useDataverse],
  )

  const reorder = useCallback(
    async (collection, ids) => {
      const before = stateRef.current[collection] ?? []
      const rank = new Map(ids.map((id, i) => [String(id), i]))
      const ordered = [...before].sort((a, b) => {
        const ra = rank.get(String(a.id)) ?? Number.MAX_SAFE_INTEGER
        const rb = rank.get(String(b.id)) ?? Number.MAX_SAFE_INTEGER
        return ra - rb
      })
      const renumbered = ordered.map((item, i) => ({ ...item, sortOrder: i * SORT_STEP }))
      setState((prev) => ({ ...prev, [collection]: renumbered }))

      if (!useDataverse) return
      const changed = renumbered.filter(
        (item) =>
          dv.isGuid(item.id) && before.find((x) => x.id === item.id)?.sortOrder !== item.sortOrder,
      )
      if (!changed.length) return
      try {
        await Promise.all(changed.map((item) => dv.updateSortOrder(item.id, item.sortOrder)))
      } catch (err) {
        console.warn("[Dataverse] reorder failed:", err.message)
        setState((prev) => ({ ...prev, [collection]: before }))
        setStatus((st) => ({ ...st, error: err.message }))
        throw err
      }
    },
    [useDataverse],
  )

  const setActive = useCallback(
    async (collection, id, isActive) => {
      const before = stateRef.current[collection] ?? []
      setState((prev) => ({
        ...prev,
        [collection]: prev[collection].map((x) => (x.id === id ? { ...x, isActive } : x)),
      }))
      if (!useDataverse || !dv.isGuid(id)) return
      try {
        await dv.updateActive(id, isActive)
      } catch (err) {
        console.warn("[Dataverse] visibility write failed:", err.message)
        setState((prev) => ({ ...prev, [collection]: before }))
        setStatus((st) => ({ ...st, error: err.message }))
        throw err
      }
    },
    [useDataverse],
  )

  const orderedAgents = useMemo(() => applyDefaultOrder(state.agents), [state.agents])
  const orderedAllAgents = useMemo(() => applyDefaultOrder(state.agents), [state.agents])

  const value = useMemo(
    () => ({
      agents: shown(orderedAgents),
      allAgents: orderedAllAgents,
      aiApps: shown(state.aiApps),
      businessApps: shown(state.businessApps),
      allAiApps: state.aiApps,
      allBusinessApps: state.businessApps,
      loading: status.loading,
      error: status.error,
      source: status.source,
      settled:
        !status.loading && (status.source === "dataverse" || !!status.error || !useDataverse),
      upsertAgent: (item) => upsert("agents", item),
      removeAgent: (id) => remove("agents", id),
      upsertAiApp: (item) => upsert("aiApps", item),
      removeAiApp: (id) => remove("aiApps", id),
      upsertBusinessApp: (item) => upsert("businessApps", item),
      removeBusinessApp: (id) => remove("businessApps", id),
      reorder,
      setActive,
      getAgent: (id) => {
        const open = shown(orderedAgents)
        return open.find((a) => a.id === id) ?? open[0]
      },
    }),
    [
      state,
      orderedAgents,
      orderedAllAgents,
      status,
      useDataverse,
      upsert,
      remove,
      reorder,
      setActive,
    ],
  )

  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>
}
