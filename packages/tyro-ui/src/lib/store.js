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

// ── Geçmişin kaydı: durumların kendisi değil, aralarındaki fark (sayfa yenilense de ⌘Z çalışsın, depo dolmasın) ──
/** from → to farkı: [değer] yerine konur, 0 silinir, { k: fark } içine iner; fark yoksa undefined */
function diff(from, to) {
  if (from === to) return undefined
  if (!plain(from) || !plain(to)) return JSON.stringify(from) === JSON.stringify(to) ? undefined : [to]
  const out = {}
  for (const k of new Set([...Object.keys(from), ...Object.keys(to)])) {
    if (!(k in to)) { out[k] = 0; continue }
    const d = k in from ? diff(from[k], to[k]) : [to[k]]
    if (d !== undefined) out[k] = d
  }
  return Object.keys(out).length ? out : undefined
}
function apply(x, d) {
  if (d === undefined || d === null) return x
  if (Array.isArray(d)) return d[0]
  const out = { ...(plain(x) ? x : null) }
  for (const [k, v] of Object.entries(d)) { if (v === 0) delete out[k]; else out[k] = apply(out[k], v) }
  return out
}
const KEPT = 20, ROOM = 300_000 // yenilemeden sonra en çok 20 adım, 300 bin karakter

/**
 * Küçük kalıcı durum: geri alma geçmişi ve localStorage. Geçmiş `<anahtar>.past` altında durur, yenilemeden sonra da geri alınır.
 * `commit` o eylemi geri alan işlevi döndürür (bildirimdeki "Geri al" için): sonraki eylemlere dokunmaz.
 *   const plan = createStore({ overrides: {} }, { key: "tyroforecast.plan.v1" })
 *   plan.commit((s) => ({ ...s, overrides: {…} }), "Nisan tahmini değişti")  → geri alınabilir
 *   const overrides = plan.use((s) => s.overrides)
 */
export function createStore(initial, { key, keep = 60 } = {}) {
  let state = initial, past = [], ahead = []
  const was = key && `${key}.past`
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null") } catch { return null /* bozuk ya da kapalı depo: baştan */ } }
  if (key) {
    const raw = read(key)
    if (raw && typeof raw === "object") {
      state = { ...initial, ...raw }
      // Yeniden eskiye: her adımın öncesi, bir sonrakinin öncesinden farkla bulunur
      const log = read(was)
      if (Array.isArray(log)) { let at = state; for (const [label, d] of log) { at = apply(at, d); past.unshift({ state: at, label }) } }
    }
  }
  const subs = new Set()
  const save = () => { if (key) try { localStorage.setItem(key, JSON.stringify(state)) } catch { globalThis.dispatchEvent?.(new Event("tyro:depo-dolu")) } }
  /** Yalnız geçmiş değişince yazılır. Sığmazsa bu oturumda kalır: geçmiş, kullanıcının işinden önemli değil */
  const log = () => {
    if (!key) return
    try {
      const out = []
      let at = state, size = 0
      for (let i = past.length - 1; i >= 0 && out.length < KEPT; i--) {
        const d = diff(at, past[i].state) ?? {}
        size += JSON.stringify(d).length
        if (size > ROOM) break
        out.push([past[i].label, d]); at = past[i].state
      }
      if (out.length) localStorage.setItem(was, JSON.stringify(out)); else localStorage.removeItem(was)
    } catch { try { localStorage.removeItem(was) } catch { /* depo kapalı */ } }
  }
  const tell = (steps) => { save(); if (steps) log(); subs.forEach((f) => f()) }
  const next = (patch) => (typeof patch === "function" ? patch(state) : { ...state, ...patch })
  const api = {
    get: () => state,
    /** Geçmişe yazmadan (seçim, görünüm) */
    set: (patch) => { state = next(patch); tell() },
    /** Geçmişe yazarak (kullanıcı eylemi). from: yazarken ya da sürüklerken `set` ile önizlenen işin başındaki durum */
    commit: (patch, label = "", from = state) => {
      const before = from, mine = { state: from, label }
      past = [...past.slice(-keep), mine]; ahead = []; state = next(patch); tell(true)
      const after = state
      return () => {
        const i = past.indexOf(mine)
        if (i < 0) return null
        past.slice(i + 1).forEach((p) => { p.state = back(p.state, before, after) })
        past = past.filter((p) => p !== mine); ahead = []
        state = back(state, before, after); tell(true)
        return label
      }
    },
    undo: () => { const p = past.pop(); if (!p) return null; ahead.push({ state, label: p.label }); state = p.state; tell(true); return p.label },
    redo: () => { const n = ahead.pop(); if (!n) return null; past.push({ state, label: n.label }); state = n.state; tell(true); return n.label },
    reset: () => { past = [...past, { state, label: "Sıfırlama" }]; state = initial; tell(true) },
    canUndo: () => past.length > 0,
    subscribe: (f) => { subs.add(f); return () => subs.delete(f) },
    use: (select = (s) => s) => select(useSyncExternalStore(api.subscribe, api.get)),
  }
  return api
}
