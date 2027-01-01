import { useSyncExternalStore } from "react"

const plain = (x) => x && typeof x === "object" && !Array.isArray(x)
/** Yalnız bir eylemin değiştirdiği yerleri geri koyar; sonradan yapılanlar durur */
function back(now, before, after) {
  if (now === after) return before
  if (Array.isArray(now) && Array.isArray(before) && Array.isArray(after)) {
    const out = now.filter((x) => before.includes(x) || !after.includes(x))
    before.forEach((x, i) => { if (!after.includes(x) && !out.includes(x)) out.splice(Math.min(i, out.length), 0, x) })
    return out
  }
  if (!plain(now) || !plain(before) || !plain(after)) return before
  const out = { ...now }
  for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (before[k] === after[k]) continue
    if (k in before) out[k] = k in now ? back(now[k], before[k], after[k]) : before[k]
    else delete out[k]
  }
  return out
}

/**
 * Küçük kalıcı durum: geri alma geçmişi ve localStorage.
 * `commit` o eylemi geri alan işlevi döndürür (bildirimdeki "Geri al" için): sonraki eylemlere dokunmaz.
 *   const plan = createStore({ overrides: {} }, { key: "tyroforecast.plan.v1" })
 *   plan.commit((s) => ({ ...s, overrides: {…} }), "Nisan tahmini değişti")  → geri alınabilir
 *   const overrides = plan.use((s) => s.overrides)
 */
export function createStore(initial, { key, keep = 60 } = {}) {
  let state = initial
  if (key) {
    try {
      const raw = JSON.parse(localStorage.getItem(key) || "null")
      if (raw && typeof raw === "object") state = { ...initial, ...raw }
    } catch { /* bozuk ya da kapalı depo: baştan */ }
  }
  let past = [], ahead = []
  const subs = new Set()
  const save = () => { if (key) try { localStorage.setItem(key, JSON.stringify(state)) } catch { globalThis.dispatchEvent?.(new Event("tyro:depo-dolu")) } }
  const tell = () => { save(); subs.forEach((f) => f()) }
  const next = (patch) => (typeof patch === "function" ? patch(state) : { ...state, ...patch })
  const api = {
    get: () => state,
    /** Geçmişe yazmadan (seçim, görünüm) */
    set: (patch) => { state = next(patch); tell() },
    /** Geçmişe yazarak (kullanıcı eylemi) */
    commit: (patch, label = "") => {
      const before = state, mine = { state, label }
      past = [...past.slice(-keep), mine]; ahead = []; state = next(patch); tell()
      const after = state
      return () => {
        const i = past.indexOf(mine)
        if (i < 0) return null
        past.slice(i + 1).forEach((p) => { p.state = back(p.state, before, after) })
        past = past.filter((p) => p !== mine); ahead = []
        state = back(state, before, after); tell()
        return label
      }
    },
    undo: () => { const p = past.pop(); if (!p) return null; ahead.push({ state, label: p.label }); state = p.state; tell(); return p.label },
    redo: () => { const n = ahead.pop(); if (!n) return null; past.push({ state, label: n.label }); state = n.state; tell(); return n.label },
    reset: () => { past = [...past, { state, label: "Sıfırlama" }]; state = initial; tell() },
    canUndo: () => past.length > 0,
    subscribe: (f) => { subs.add(f); return () => subs.delete(f) },
    use: (select = (s) => s) => select(useSyncExternalStore(api.subscribe, api.get)),
  }
  return api
}
