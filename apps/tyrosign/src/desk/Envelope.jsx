// Zarf ve mühür: yayımlanan kimlik zarfın içinde durur. Mühürden sonra değişen her alan bir çatlak; mühür basılınca küre balmumuna iner.
import { useEffect, useImperativeHandle, useMemo, useRef, useState } from "react"
import { day, isCalm, Num, Orb } from "@tyro/ui"
import { pal } from "../brand/index.js"
import { Item, useDesk } from "./Item.jsx"
import { waxOf } from "./wax.js"

const store = new Map()
/** Aynı mühür bir kez dökülür: { company, no, color, seed } → model sözü */
export const wax = (s) => { const k = `${s.company}|${s.no}|${s.color}|${s.seed}`; if (!store.has(k)) { if (store.size > 24) store.delete(store.keys().next().value); store.set(k, waxOf(s)) } return store.get(k) }
export const waxSpec = (id, content, no) => ({ company: content.companyId, no, color: pal(content.palette).accent, seed: `${id}:${no}` })
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
const inQ = (p) => p * p * p, back = (p) => 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2

/** Zarfın üstündeki balmumu tuvali. ref: { at() → masadaki yer, pour(spec), press(), cool() } */
function Wax({ spec, cracks, handle }) {
  const { lamp } = useDesk(), cv = useRef(null), st = useRef({ cur: null, next: null, melt: 1, press: 1, hot: 0, cr: [0, 0, 0, 0, 0], dirty: true })
  const key = spec && `${spec.company}|${spec.no}|${spec.color}|${spec.seed}`
  useEffect(() => { let on = true; const s = st.current; if (!spec) { s.cur = null; s.dirty = true; lamp.wake(); return undefined } wax(spec).then((m) => { if (!on) return; s.cur = m; if (s.next === m && s.press === 1) s.next = null; s.dirty = true; lamp.wake() }); return () => { on = false } }, [key]) // eslint-disable-line
  // Çatlaklar tek tek yürür, geri alınca kapanır
  useEffect(() => { const s = st.current; s.cr.forEach((c, i) => { const to = i < cracks ? 1 : 0; if (c === to) return; const run = (s.run = (s.run ?? 0) + 1); s[`r${i}`] = run; lamp.tween(isCalm() ? 1 : 420, (p) => { if (s[`r${i}`] !== run) return; s.cr[i] = c + (to - c) * p; s.dirty = true }, undefined, i * 70) }) }, [cracks, lamp])
  useEffect(() => lamp.listen((pos, t, dt, lit) => {
    const s = st.current, o = lamp.get("zarf"), c = cv.current
    if (!o || !c || !(lit || s.dirty || o.held || o.vr)) return false
    s.dirty = false
    const a = (-o.rot * Math.PI) / 180, dx = pos.x - o.x, dy = pos.y - o.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1.25, Math.max(0.6, d / (300 * lamp.u))), lx = ((dx * Math.cos(a) - dy * Math.sin(a)) / d) * k, ly = ((dx * Math.sin(a) + dy * Math.cos(a)) / d) * k, g = c.getContext("2d")
    g.clearRect(0, 0, c.width, c.height)
    if (s.cur && s.cur !== s.next) { g.globalAlpha = s.next ? Math.max(0, 1 - s.melt * 1.15) : 1; g.drawImage(s.cur.paint({ lx, ly, cracks: s.cr }), 0, 0); g.globalAlpha = 1 }
    if (s.next) g.drawImage(s.next.paint({ lx, ly, melt: s.melt, press: s.press, hot: s.hot }), 0, 0)
    c.parentElement.style.setProperty("--sx", `${(-lx * 5).toFixed(1)}px`); c.parentElement.style.setProperty("--sy", `${(-ly * 5).toFixed(1)}px`); c.parentElement.style.setProperty("--m", s.next && !s.cur ? s.melt.toFixed(3) : 1); c.parentElement.style.setProperty("--hot", s.hot.toFixed(3))
    return false
  }), [lamp])
  useImperativeHandle(handle, () => {
    const s = st.current, set = (o) => { Object.assign(s, o); s.dirty = true }
    return {
      at() { const o = lamp.get("zarf"), a = (o.rot * Math.PI) / 180, y = o.h * 0.075; return { x: o.x - Math.sin(a) * y, y: o.y + Math.cos(a) * y } },
      async pour(sp) { const m = await wax(sp); set({ next: m, melt: 0.02, press: 0, hot: 1 }); return lamp.tween(620, (p) => set({ melt: Math.min(1, back(p)) * 0.985 + 0.015 })) },
      press: () => lamp.tween(130, (p) => set({ press: p }), (p) => p * (2 - p)),
      async cool() { await lamp.tween(2800, (p) => set({ hot: 1 - p }), (p) => 1 - (1 - p) ** 2); const n = s.next; set({ hot: 0 }); if (n && s.cur === n) set({ next: null }) },
    }
  }, [lamp]) // eslint-disable-line
  return <span className="sgm-wax"><i /><canvas ref={cv} width={320} height={320} /></span>
}

/** Zarf + küre. press ref'i dışarıdan basmak için: ref.current(düşenDamla) */
export function Envelope({ seal, cracks, onCommit, api }) {
  const { me, go, lamp, spots } = useDesk(), pad = useRef(null), drop = useRef(null), ring = useRef(null), [mood, setMood] = useState("idle"), [busy, setBusy] = useState(false), run = useRef(false), done = useRef(onCommit)
  done.current = onCommit
  const spec = useMemo(() => seal && waxSpec(me.id, seal.content, seal.no), [seal, me.id])
  const home = () => { const o = lamp.get("kure"), { w, h } = lamp.size; o.gx = spots.kure.x * w; o.gy = spots.kure.y * h }
  // Basma anı: damla uçar, balmumu yayılır, küre iner, masa sıçrar, karanlık mühürden dışa açılır: yayın her yüzeye ulaşır
  const go2 = async (from) => {
    if (run.current) return
    const next = done.current("hazir")
    if (!next) { const o = lamp.get("kure"); lamp.tween(420, (p) => { o.rot = Math.sin(p * 19) * 13 * (1 - p); o.dirty = true }, (p) => p); return }
    if (isCalm()) { done.current("bas"); return }
    run.current = true; setBusy(true); setMood("think")
    let paid = false; const pay = () => { if (!paid) { paid = true; done.current("bas") } }
    run.pay = pay
    const o = lamp.get("kure"), u = lamp.u, t = pad.current.at(), r = lamp.stage().getBoundingClientRect(), sx = from ? from.x - r.left : t.x - 90 * u, sy = from ? from.y - r.top : t.y + 160 * u, d = drop.current
    o.busy = true; o.el.style.zIndex = 9999; lamp.get("zarf").el.style.zIndex = 9998; lamp.aim({ x: t.x - 130 * u, y: t.y - 170 * u })
    const v = ring.current; v.style.setProperty("--x", `${t.x}px`); v.style.setProperty("--y", `${t.y}px`); v.getAnimations().forEach((a) => a.cancel()); v.animate([{ opacity: 0, transform: "scale(1.7)" }, { opacity: 1, transform: "scale(1)" }], { duration: 620, easing: "cubic-bezier(.3,0,.2,1)", fill: "forwards" })
    o.gx = t.x - 74 * u; o.gy = t.y - 96 * u; o.up = 0.8
    d.style.setProperty("--tone", pal(me.palette).accent); d.style.opacity = 1
    await lamp.tween(460, (p) => { const q = 1 - (1 - p) ** 1.6, z = Math.sin(p * Math.PI); d.style.transform = `translate(${sx + (t.x - sx) * q}px,${sy + (t.y - sy) * q - z * 90 * u}px) scale(${(0.8 + z * 0.9).toFixed(3)}, ${(0.8 + z * 0.9 - p ** 6 * 0.5).toFixed(3)})` }, (p) => p)
    if (!pad.current) return // törenin ortasında sayfadan çıkıldı; mühür ayrılırken basıldı
    d.style.opacity = 0
    const pouring = pad.current.pour(next)
    await wait(300)
    o.gx = t.x; o.gy = t.y; o.up = 1; setMood("idle")
    await pouring; await wait(90)
    if (!pad.current) return
    o.x = t.x; o.y = t.y; o.air = 0
    await lamp.tween(170, (p) => { o.lift = 1 - p; o.up = 1 - p; o.vl = 0 }, inQ)
    if (!pad.current) return
    o.up = 0; o.lift = 0; pad.current.press(); lamp.shock(t.x, t.y, 1, ["kure"]); navigator.vibrate?.([18, 30, 8]); pay()
    v.animate([{ opacity: 1, transform: "scale(1)" }, { opacity: 1, offset: 0.7 }, { opacity: 0, transform: "scale(15)" }], { duration: 1150, easing: "cubic-bezier(.3,.5,.4,1)", fill: "forwards" })
    await lamp.tween(360, (p) => { o.gr = Math.sin(p * Math.PI) * 9 }, (p) => p)
    if (!pad.current) return
    pad.current.cool(); lamp.aim(null); setMood("happy"); o.up = 0.9; o.gy = t.y - 40 * u
    await wait(280); home(); await wait(330)
    if (!pad.current) return
    o.up = 0; o.busy = false; o.gr = 0; home(); lamp.wake()
    run.current = false; run.pay = null; setBusy(false); setTimeout(() => setMood("idle"), 1500)
  }
  useImperativeHandle(api, () => go2)
  useEffect(() => () => { run.pay?.(); lamp.aim(null) }, []) // eslint-disable-line
  const near = (o) => { const t = pad.current.at(); if (Math.hypot(o.gx - t.x, o.gy - t.y) < 95 * lamp.u) { go2(); return true } home(); lamp.wake(); return true }
  const p = pal(me.palette)
  return (
    <>
      <Item id="zarf" light="muhur" label={seal ? `Mühürlü zarf, sürüm ${seal.no}` : "Mühürsüz zarf"} what="yayındaki ve eski hâllerin" z={11} paper className="sgm-env" data-draft={cracks > 0 || !seal || undefined} style={{ "--paper": p.tint, "--inner": p.accent, "--pen": p.ink, "--glow": `color-mix(in oklab, ${p.accent} 55%, #ff9a4a)` }} open={{ label: "Sürümler", run: () => go("masa/surumler") }} onTap={() => go("masa/surumler")}>
        <svg viewBox="0 0 300 200" aria-hidden="true">
          <path className="b" d="M0 8Q0 0 8 0H292Q300 0 300 8V192Q300 200 292 200H8Q0 200 0 192Z" /><path className="l" d="M2 6 118 104Q126 110 120 118L4 197Q0 194 0 190V8Z" /><path className="r" d="M298 6 182 104Q174 110 180 118L296 197Q300 194 300 190V8Z" /><path className="d" d="M5 198 136 104Q150 95 164 104L295 198Q292 200 290 200H10Q7 200 5 198Z" />
        </svg>
        <svg className="sgm-flap" viewBox="0 0 300 200" aria-hidden="true"><path className="s" d="M3 3 138 112Q150 121 162 112L297 3Z" /><path className="f" d="M4 1H296Q300 2 297 6L163 110Q150 119 137 110L3 6Q0 2 4 1Z" /></svg>
        <Wax spec={spec} cracks={cracks} handle={pad} />
        <div className="sgm-no">{seal && <><Num v={seal.no} /><span>{day(seal.at)}</span></>}</div>
      </Item>
      <span ref={ring} className="sgm-ring" aria-hidden="true" /><i ref={drop} className="sgm-drop" aria-hidden="true" />
      <Item id="kure" label="Küre" what="dokun, yeni hâlin yayına çıksın" z={52} className="sgm-orb" data-busy={busy || undefined} onTap={() => go2()} onDrop={near}><Orb size="100%" mood={mood} /></Item>
    </>
  )
}
