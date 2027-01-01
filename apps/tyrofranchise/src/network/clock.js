// Saat: levhanın gösterdiği gün. Sürüklerken ve oynatırken her karede değişir; React yalnız ay değişince haberdar olur.
import { useSyncExternalStore } from "react"
import { clamp } from "@tyro/ui"
import { ENDS, FIRST, monthAt } from "./model.js"

const SPEED = -FIRST / 15 // 24 ay 15 saniyede
export function createClock(t = 0) {
  const subs = new Set(), tell = () => subs.forEach((f) => f())
  const c = {
    t, playing: false, glide: null, onEnd: null,
    subscribe: (f) => { subs.add(f); return () => subs.delete(f) },
    set(v) { c.playing = false; c.glide = null; c.t = clamp(v, FIRST, 0); tell() },
    /** Yumuşak geçiş: ms içinde verilen güne. Yoldayken hedef değişirse hız kesilmez (baştan hızlanmaz, yalnız yavaşlar) */
    to(v, ms = 700, then) { c.glide = { a: c.t, b: clamp(v, FIRST, 0), p: 0, ms, then, rolling: c.playing || !!c.glide }; c.playing = false; tell() },
    /** Küre nereye gidiyor: duruyorsa olduğu gün */
    get aim() { return c.glide?.b ?? c.t },
    /** Oynat: sondaysa önce başa sarar (ışıklar geri geri söner), sonra bir bir yakar */
    play() { const go = () => { c.glide = null; c.playing = true; tell() }; if (c.t > -20) c.to(FIRST, 1100, go); else go() },
    stop() { c.playing = false; c.glide = null; tell() },
    get busy() { return c.playing || !!c.glide },
    tick(dt) {
      if (c.glide) {
        const g = c.glide; g.p = Math.min(1, g.p + (dt * 1000) / g.ms); const e = g.rolling ? 1 - (1 - g.p) ** 3 : g.p < 0.5 ? 4 * g.p ** 3 : 1 - (-2 * g.p + 2) ** 3 / 2
        c.t = g.a + (g.b - g.a) * e
        if (g.p >= 1) { c.glide = null; g.then?.() }
        tell()
      } else if (c.playing) { c.t = Math.min(0, c.t + SPEED * dt); if (c.t >= 0) { c.playing = false; c.onEnd?.() } tell() }
    },
  }
  return c
}
/** Gösterilen ay (0-24): en yakın ay sonu */
export const useMonth = (clock) => useSyncExternalStore(clock.subscribe, () => Math.round(monthAt(clock.t)))
export const usePlaying = (clock) => useSyncExternalStore(clock.subscribe, () => clock.playing || (!!clock.glide && !!clock.glide.then))
/** Güne en yakın ay sonu */
export const snapDay = (t) => ENDS.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a))
