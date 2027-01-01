import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"

/** Kabın ölçüsü: const [ref, { w, h }] = useSize() */
export function useSize() {
  const ref = useRef(null)
  const [s, set] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const read = () => { const w = el.clientWidth, h = el.clientHeight; set((p) => (p.w === w && p.h === h ? p : { w, h })) }
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, s]
}

const mq = (q) => ({ sub: (f) => { const m = matchMedia(q); m.addEventListener("change", f); return () => m.removeEventListener("change", f) }, get: () => matchMedia(q).matches })
const PHONE = mq("(max-width: 760px)")
// Tablet ve alçak pencere (yan çevrilmiş telefon, büyütülmüş ekran): kenar çubuğu dar durur, açılınca sayfanın üstüne gelir
const SNUG = mq("(min-width: 761px) and (max-width: 1100px), (min-width: 761px) and (max-height: 480px)")
// Merceğin yanında sahneye yer kalıyor mu
const ROOMY = mq("(min-width: 1081px)")
const CALM = mq("(prefers-reduced-motion: reduce)")
export const usePhone = () => useSyncExternalStore(PHONE.sub, PHONE.get)
export const useRoomy = () => useSyncExternalStore(ROOMY.sub, ROOMY.get)
export const useSnug = () => useSyncExternalStore(SNUG.sub, SNUG.get)
export const useCalm = () => useSyncExternalStore(CALM.sub, CALM.get)
export const isCalm = () => CALM.get()

/** Klavye: useKeys({ "mod+k": fn, "escape": fn, "j": fn }) · yazı alanındayken yalnız mod'lu ve escape */
export function useKeys(map, on = true) {
  const ref = useRef(map)
  ref.current = map
  useEffect(() => {
    if (!on) return undefined
    const f = (e) => {
      const typing = e.target.closest?.("input, textarea, select, [contenteditable=true]")
      const mod = e.metaKey || e.ctrlKey
      const k = `${mod ? "mod+" : ""}${e.shiftKey && e.key.length > 1 ? "shift+" : ""}${e.key.toLowerCase()}`
      const fn = ref.current[k]
      // Yazı kutusunda yalnız kısayollar çalışır; geri al ve yinele orada metnindir. Sürgüde metin yok: geri al uygulamanındır
      if (!fn || (typing && k !== "escape" && (!mod || (typing.type !== "range" && /^mod\+(shift\+)?[zy]$/.test(k))))) return
      if (fn(e) !== false) e.preventDefault()
    }
    window.addEventListener("keydown", f)
    return () => window.removeEventListener("keydown", f)
  }, [on])
}

/** Dışarı basınca kapan */
export function useOutside(refs, onOut, on = true) {
  const cb = useRef(onOut)
  cb.current = onOut
  useEffect(() => {
    if (!on) return undefined
    const f = (e) => { if (![refs].flat().some((r) => r.current?.contains(e.target))) cb.current(e) }
    document.addEventListener("pointerdown", f, true)
    return () => document.removeEventListener("pointerdown", f, true)
  }, [on]) // eslint-disable-line
}

/** requestAnimationFrame döngüsü; `on` kapanınca durur */
export function useFrame(fn, on = true) {
  const cb = useRef(fn)
  cb.current = fn
  useEffect(() => {
    if (!on) return undefined
    let id, last = performance.now()
    const loop = (t) => { const dt = Math.min(64, t - last); last = t; if (cb.current(t, dt) !== false) id = requestAnimationFrame(loop) }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [on])
}

/** 0'dan 1'e bir kez akan süre: const p = useReveal(900) (sakin harekette doğrudan 1) */
export function useReveal(ms = 900, key = 0, delay = 0) {
  const [p, set] = useState(isCalm() ? 1 : 0)
  useEffect(() => {
    if (isCalm()) { set(1); return undefined }
    let id
    const t0 = performance.now() + delay
    const loop = (t) => { const x = Math.min(1, Math.max(0, (t - t0) / ms)); set(1 - Math.pow(1 - x, 4)); if (x < 1) id = requestAnimationFrame(loop) }
    set(0)
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [ms, key, delay])
  return p
}

/** Yumuşak geçen sayı ya da sayı dizisi (yay) */
export function useSpring(target, { stiffness = 170, damping = 24 } = {}) {
  const many = Array.isArray(target)
  const key = many ? target.join() : target
  const st = useRef(null)
  if (!st.current) st.current = { x: many ? [...target] : [target], v: (many ? target : [target]).map(() => 0) }
  const [, force] = useState(0)
  useEffect(() => {
    const goal = many ? target : [target], s = st.current
    if (isCalm() || s.x.length !== goal.length) { s.x = [...goal]; s.v = goal.map(() => 0); force((n) => n + 1); return undefined }
    let id, last = performance.now()
    const loop = (t) => {
      const dt = Math.min(0.032, (t - last) / 1000); last = t
      let moving = false
      for (let i = 0; i < goal.length; i++) {
        const a = stiffness * (goal[i] - s.x[i]) - damping * s.v[i]
        s.v[i] += a * dt; s.x[i] += s.v[i] * dt
        if (Math.abs(goal[i] - s.x[i]) > 1e-3 * (1 + Math.abs(goal[i])) || Math.abs(s.v[i]) > 1e-3 * (1 + Math.abs(goal[i]))) moving = true
        else { s.x[i] = goal[i]; s.v[i] = 0 }
      }
      force((n) => n + 1)
      if (moving) id = requestAnimationFrame(loop)
    }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [key]) // eslint-disable-line
  return many ? st.current.x : st.current.x[0]
}

// ── Adres: #/bayiler/b-12?ay=3 ──
const readHash = () => window.location.hash.replace(/^#\/?/, "")
const subHash = (f) => { window.addEventListener("hashchange", f); return () => window.removeEventListener("hashchange", f) }
export function go(path, query, { replace = false } = {}) {
  const q = query ? new URLSearchParams(Object.entries(query).filter(([, v]) => v != null && v !== "")).toString() : ""
  const next = `#/${String(path).replace(/^\//, "")}${q ? `?${q}` : ""}`
  if (replace) { history.replaceState(null, "", next); window.dispatchEvent(new HashChangeEvent("hashchange")) } else window.location.hash = next
}
/** { page, parts, query, go } */
export function useRoute(home = "") {
  const h = useSyncExternalStore(subHash, readHash)
  const [p, q = ""] = h.split("?")
  const parts = (p || home).split("/").filter(Boolean).map(decodeURIComponent)
  return { page: parts[0] ?? home, parts, query: Object.fromEntries(new URLSearchParams(q)), go }
}

/** Tema: aydınlık/koyu; bütün tyro uygulamaları aynı tercihi paylaşır */
// Ana uygulamayla aynı anahtar: seçilen tema bütün ailede geçer. `-v1` eski kayıtlar için okunur.
const THEME = "tyro-theme"
const themeSubs = new Set()
export const readTheme = () => { try { return (localStorage.getItem(THEME) ?? localStorage.getItem("tyro-theme-v1")) === "dark" ? "dark" : "light" } catch { return "light" } }
export function setTheme(t) {
  try { localStorage.setItem(THEME, t) } catch { /* özel pencere */ }
  document.documentElement.dataset.tyTheme = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "dark" ? "#08080b" : "#f4f4f6")
  themeSubs.forEach((f) => f())
}
export function useTheme() {
  const t = useSyncExternalStore((f) => { themeSubs.add(f); return () => themeSubs.delete(f) }, () => document.documentElement.dataset.tyTheme ?? readTheme())
  return [t, useCallback((n) => setTheme(n ?? (readTheme() === "dark" ? "light" : "dark")), [])]
}

/** Kabuğu olmayan yerde (ör. tyro Trade'in anasayfası) gövdeye taşınan pencereler de uygulamanın ışığını alsın. */
export const floatApp = () => (document.documentElement.dataset.tyApp ? undefined : document.querySelector("[data-ty-app]")?.dataset.tyApp)
