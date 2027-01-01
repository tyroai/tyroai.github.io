import { createContext, useCallback, useEffect, useMemo, useState } from "react"
import { useIsAuthenticated } from "@azure/msal-react"
import { seedAgents, seedAiApps, seedBusinessApps } from "@/data/seedConfig"
import { isMsalConfigured } from "@/lib/msal"
import {
  readHidden,
  pendingHiddenSeed,
  markHiddenSeedApplied,
  writeHidden,
  applyVisibility,
  readOrder,
  writeOrder,
  applyOrder,
} from "@/lib/visibility"
import { hoistDefaultAgent } from "@/lib/surfaceAgent"
import * as dv from "@/lib/dataverse"
import { filterAgentsByTyro, liveAgentsOnly, useTyroAgentAccess } from "@/lib/tyroAgentAccess"

const STORAGE_KEY = "tyrotrade-config-v1"
const COLLECTIONS = ["agents", "aiApps", "businessApps"]

export const ConfigContext = createContext(null)

function readCache() {
  if (typeof window === "undefined") {
    return { agents: seedAgents, aiApps: seedAiApps, businessApps: seedBusinessApps }
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { agents: seedAgents, aiApps: seedAiApps, businessApps: seedBusinessApps }
    const parsed = JSON.parse(raw)
    return {
      agents: Array.isArray(parsed.agents)
        ? parsed.agents.map((a) => ({ ...a, logo: null }))
        : seedAgents,
      aiApps: Array.isArray(parsed.aiApps) ? parsed.aiApps : seedAiApps,
      businessApps: Array.isArray(parsed.businessApps) ? parsed.businessApps : seedBusinessApps,
    }
  } catch {
    return { agents: seedAgents, aiApps: seedAiApps, businessApps: seedBusinessApps }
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

const nameKey = (x) => (x.name ?? "").trim().toLowerCase()

function mergeServerData(prev, data) {
  const merged = {}
  for (const key of COLLECTIONS) {
    const serverList = data[key] || []
    const prevList = prev[key] || []
    const prevById = new Map(prevList.map((x) => [x.id, x]))
    const prevByName = new Map(prevList.map((x) => [nameKey(x), x]))
    const withLogos = serverList.map((row) => {
      if (key === "agents") return row
      const cached = prevById.get(row.id) || prevByName.get(nameKey(row))
      return cached?.logo ? { ...row, logo: cached.logo } : row
    })
    merged[key] = withLogos
  }
  return merged
}

export function ConfigProvider({ children }) {
  const [state, setState] = useState(readCache)
  const [status, setStatus] = useState({ loading: false, error: null, source: "local" })
  const [reloadTick, setReloadTick] = useState(0)
  const retryCatalog = useCallback(() => setReloadTick((n) => n + 1), [])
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
        console.warn("[Dataverse] fetch failed, using cached/seed:", err.message)
        setStatus({
          loading: false,
          error: { code: err.code ?? null, message: err.message },
          source: "local",
        })
      })
    return () => {
      cancelled = true
    }
  }, [useDataverse, reloadTick])

  useEffect(() => {
    writeCache(state)
  }, [state])

  const [hidden, setHidden] = useState(readHidden)

  const [order, setOrder] = useState(readOrder)

  const setOrderFor = useCallback((collection, ids) => {
    setOrder((prev) => {
      const next = { ...prev, [collection]: ids.map(String) }
      writeOrder(next)
      return next
    })
  }, [])

  const setHiddenFor = useCallback((collection, ids) => {
    setHidden((prev) => {
      const next = { ...prev, [collection]: [...new Set(ids.map(String))] }
      writeHidden(next)
      return next
    })
  }, [])

  useEffect(() => {
    if (isMsalConfigured && status.source !== "dataverse") return
    const seed = pendingHiddenSeed(state.agents)
    if (!seed) return
    if (seed.length) {
      setHidden((prev) => {
        const next = { ...prev, agents: [...new Set([...prev.agents, ...seed])] }
        writeHidden(next)
        return next
      })
    }
    markHiddenSeedApplied()
  }, [state.agents, status.source])

  const orderedAgents = useMemo(
    () =>
      order.agents?.length
        ? applyOrder(state.agents, order.agents)
        : hoistDefaultAgent(state.agents),
    [state.agents, order.agents],
  )
  const orderedBusinessApps = useMemo(
    () => applyOrder(state.businessApps, order.businessApps),
    [state.businessApps, order.businessApps],
  )
  const tyroApps = useTyroAgentAccess(useDataverse)
  const visibleAgents = useMemo(
    () =>
      filterAgentsByTyro(
        liveAgentsOnly(applyVisibility(orderedAgents, hidden.agents), useDataverse),
        tyroApps,
      ),
    [orderedAgents, hidden.agents, tyroApps, useDataverse],
  )
  const visibleBusinessApps = useMemo(
    () => applyVisibility(orderedBusinessApps, hidden.businessApps),
    [orderedBusinessApps, hidden.businessApps],
  )

  const value = useMemo(
    () => ({
      agents: visibleAgents,
      allAgents: orderedAgents,
      allBusinessApps: orderedBusinessApps,
      aiApps: state.aiApps,
      businessApps: visibleBusinessApps,
      hidden,
      setHiddenFor,
      order,
      setOrderFor,
      loading: status.loading,
      error: status.error,
      source: status.source,
      retryCatalog,
      getAgent: (id) => visibleAgents.find((a) => a.id === id) ?? visibleAgents[0],
    }),
    [
      state,
      orderedAgents,
      orderedBusinessApps,
      visibleAgents,
      visibleBusinessApps,
      hidden,
      setHiddenFor,
      order,
      setOrderFor,
      status,
      retryCatalog,
    ],
  )

  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>
}
