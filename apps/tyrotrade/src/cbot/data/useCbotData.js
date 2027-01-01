import { useEffect, useState, useSyncExternalStore } from "react"

const BASE = `${import.meta.env.BASE_URL}cbot-data/`
const inflight = new Map()
const known = new Set()
const listeners = new Set()
let epoch = 0
let refreshing = null
const live = new Map()
let published = null

async function overlayLive() {
  if (!live.size) return
  const manifest = published ?? (await loadCbotFile("manifest").catch(() => null))
  if (!manifest) return
  const sources = { ...manifest.sources }
  for (const [id, item] of [...live]) {
    const period = manifest.sources?.[id]?.period
    if (period && item.entry.period && period >= item.entry.period) {
      live.delete(id)
      continue
    }
    sources[id] = item.entry
    for (const [file, json] of Object.entries(item.files)) {
      known.add(file)
      inflight.set(file, Promise.resolve(json))
    }
  }
  inflight.set("manifest", Promise.resolve({ ...manifest, sources }))
}

export async function applyLiveData(items) {
  for (const [id, item] of Object.entries(items ?? {})) live.set(id, item)
  await overlayLive()
  epoch += 1
  listeners.forEach((notify) => notify())
}

function fetchFile(file) {
  return fetch(`${BASE}${file}.json`, { cache: "no-cache" })
    .then((res) => {
      if (!res.ok) throw new Error(`cbot-data ${file}: ${res.status}`)
      return res.json()
    })
    .then((json) => {
      if (file === "manifest") published = json
      return json
    })
}

export function loadCbotFile(file) {
  known.add(file)
  if (!inflight.has(file)) {
    const request = fetchFile(file).catch((err) => {
      if (inflight.get(file) === request) inflight.delete(file)
      throw err
    })
    inflight.set(file, request)
  }
  return inflight.get(file)
}

export function subscribeCbotRefresh(notify) {
  listeners.add(notify)
  return () => listeners.delete(notify)
}

export function refreshCbotData() {
  if (!refreshing) {
    const files = [...new Set(["manifest", ...known])]
    refreshing = Promise.allSettled(files.map((file) => fetchFile(file)))
      .then(async (results) => {
        const failed = []
        results.forEach((result, i) => {
          if (result.status === "fulfilled") {
            known.add(files[i])
            inflight.set(files[i], Promise.resolve(result.value))
          } else {
            failed.push(files[i])
          }
        })
        await overlayLive()
        epoch += 1
        listeners.forEach((notify) => notify())
        return { failed }
      })
      .finally(() => {
        refreshing = null
      })
  }
  return refreshing
}

const getEpoch = () => epoch

export function useCbotData(file) {
  const [state, setState] = useState({ file, status: "loading", data: null })
  const refreshed = useSyncExternalStore(subscribeCbotRefresh, getEpoch)
  useEffect(() => {
    let alive = true
    loadCbotFile(file)
      .then((data) => alive && setState({ file, status: "ready", data }))
      .catch(() => alive && setState({ file, status: "error", data: null }))
    return () => {
      alive = false
    }
  }, [file, refreshed])
  return state.file === file ? state : { file, status: "loading", data: null }
}
