// Levha: tuval, imleç, klavye ve levhaya tutunan etiketler. Çizimin kendisi scene.js'te; burası yalnız elini levhaya uzatır.
import { useEffect, useImperativeHandle, useMemo, useRef, useState } from "react"
import { hideTip, lightTarget, Orb, showTip, tipBox, usePhone, useSize, useTheme } from "@tyro/ui"
import { SHAPES } from "@/state/index.js"
import { lamps } from "./model.js"
import { X, Y } from "./pins.js"
import { Scene } from "./scene.js"

const COLORS = ["light", "hot", "ink", "paper", "ash"]
const readColors = (el) => { const css = getComputedStyle(el), v = (n) => css.getPropertyValue(n).trim(); return Object.fromEntries(COLORS.map((k) => [k, { light: v("--ty-light"), hot: v("--ty-light-hi"), ink: v("--ty-ink"), paper: v("--ty-paper"), ash: v("--ag-kul") }[k]])) }

/**
 * see: { metric, region, plate, dealer, as, regionOf } · tags: [{ key, at: "bayi:b-17"|"yer"|"merkez", xy, text, note, kind }]
 * onPick({ id, plate, lon, lat }) · tipOf(hit) → [başlık, satırlar] · rev: veri değişti işareti
 * inset: kart boyu. Sayfa üstünden kaydırılır (teker ve dikey parmak sayfanındır), levha telefonda da yatay durur
 */
export function Relief({ ref, clock, see, focus, pad, tags, onPick, tipOf, rev, label, onStep, inset = false }) {
  const [box, { w, h }] = useSize(), cv = useRef(null), scene = useRef(null), phone = usePhone() && !inset, [theme] = useTheme(), drag = useRef(null), [grab, setGrab] = useState(false), fingers = useRef(new Map()), [news, setNews] = useState([]), [, bind] = useState(0)
  useEffect(() => {
    const s = (scene.current = new Scene(cv.current, phone, clock, inset)); s.theme(readColors(cv.current), document.documentElement.dataset.tyTheme === "dark"); s.data()
    s.onBirth = (l) => { const key = `d-${l.id}-${performance.now() | 0}`; setNews((n) => [...n.slice(-3), { key, at: `bayi:${l.id}`, text: l.name, kind: "dogum" }]); setTimeout(() => setNews((n) => n.filter((x) => x.key !== key)), 1900) }
    bind((n) => n + 1) // sahne yenilendi: etiketler yeniden tutunsun
    if (import.meta.env.DEV) window.__ag = s
    return () => { s.close(); scene.current = null }
  }, [phone, clock])
  useEffect(() => { scene.current?.theme(readColors(cv.current), theme === "dark") }, [theme, phone])
  useEffect(() => { // kahraman rakam ve altındaki satır engeldir (satırın en uzun hâli kadar): küre para uyarısını örtmez
    const el = phone ? null : box.current.parentElement.querySelector(".ty-hero")
    scene.current?.resize(w, h, pad, el && [el.offsetLeft + Math.max(21 * parseFloat(getComputedStyle(document.documentElement).fontSize), el.offsetWidth), el.offsetTop + el.offsetHeight])
  }, [w, h, pad, phone]) // eslint-disable-line
  useEffect(() => { scene.current?.data() }, [rev, phone])
  useEffect(() => { scene.current?.look(see) }, [see, phone])
  useEffect(() => {
    const s = scene.current; if (!s || !w) return
    if (focus?.box) s.cam.box(focus.box, focus.shift, focus.max); else s.cam.look(focus?.shift ?? {})
    s.wake()
  }, [focus, w, h, phone])
  useImperativeHandle(ref, () => ({ get scene() { return scene.current } }), [phone])

  // Işık hedefleri: her bayi, her il ve levhanın bütünü (tuvalde çizildikleri için adla kaydedilir)
  useEffect(() => {
    const s = () => scene.current, off = [lightTarget("ag-harita", () => s()?.rect("harita")), ...SHAPES.map((p) => lightTarget(`il-${p.plate}`, () => s()?.rect("il", p.plate))), ...lamps().map((l) => lightTarget(`bayi-${l.id}`, () => s()?.rect("bayi", l.id)))]
    return () => off.forEach((f) => f())
  }, [rev, phone])

  const spot = (e) => { const r = box.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  const tell = (hit, e) => { const t = !clock.playing && hit && tipOf(hit); if (!t) { hideTip(); return } const p = hit.id ? scene.current.rect("bayi", hit.id) : null; showTip(p ? p.left + p.width / 2 : e.clientX, p ? p.top + 8 : e.clientY - 8, tipBox(t[0], t[1])) }
  const down = (e) => {
    if (e.button) return
    fingers.current.set(e.pointerId, [e.clientX, e.clientY]); e.currentTarget.setPointerCapture(e.pointerId)
    const [x, y] = spot(e); drag.current = { x: e.clientX, y: e.clientY, far: 0 }; hideTip(); scene.current.point(scene.current.pick(x, y, e.pointerType === "touch" ? 16 : 9), true)
  }
  /** Yaklaş: ekrandaki (x0,y0) noktası (x1,y1) noktasına gelir. En uzakta levha yerine döner */
  const near = (s, x0, y0, x1, y1, zoom) => {
    const r = box.current.getBoundingClientRect(), a = s.cam.ground(x0 - r.left, y0 - r.top), b = s.cam.ground(x1 - r.left, y1 - r.top), to = s.cam.to, was = to.zoom, z = Math.min(6, Math.max(1, zoom))
    if (a) { const k = 1 - was / z; to.x += (a[0] - to.x) * k; to.y += (a[1] - to.y) * k; if (b) { to.x += a[0] - b[0]; to.y += a[1] - b[1] } }
    if (z <= 1.02) { to.x = s.cam.home.x; to.y = s.cam.home.y }
    to.zoom = z; s.wake()
  }
  const move = (e) => {
    const s = scene.current, [x, y] = spot(e), d = drag.current, f = fingers.current
    if (!s) return
    if (d && f.size === 2 && f.has(e.pointerId) && !inset) { // iki parmak: aradaki yer parmakların altında kalır, birlikte kayınca levha da kayar
      const see = () => { const [a, b] = [...f.values()]; return [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }
      const [g0, x0, y0] = see(); f.set(e.pointerId, [e.clientX, e.clientY]); const [g1, x1, y1] = see()
      near(s, x0, y0, x1, y1, (s.cam.to.zoom * g1) / g0); d.far = 99; return
    }
    if (f.has(e.pointerId)) f.set(e.pointerId, [e.clientX, e.clientY])
    if (d) {
      const dx = e.clientX - d.x, dy = e.clientY - d.y; d.far += Math.abs(dx) + Math.abs(dy)
      if (d.far > 6) { if (!grab) { setGrab(true); s.point(null) } s.cam.orbit(dx * -0.0032, dy * -0.0032); s.wake() }
      d.x = e.clientX; d.y = e.clientY; return
    }
    const hit = s.pick(x, y); s.point(hit); tell(hit, e); box.current.dataset.hot = hit.id ? "bayi" : hit.plate ? "il" : ""
  }
  const up = (e) => {
    const s = scene.current, d = drag.current; fingers.current.delete(e.pointerId)
    if (fingers.current.size) { if (d) [d.x, d.y] = [...fingers.current.values()][0]; return } // kalan parmak sıçratmasın
    drag.current = null; setGrab(false)
    if (!s || !d) return
    if (d.far <= 6 && e.type !== "pointercancel") { hideTip(); onPick(s.pick(...spot(e), e.pointerType === "touch" ? 18 : 9)) } // yarıda kesilen dokunuş (sayfa kaydı) seçim değildir
    s.point(null)
  }
  // Teker sayfayı kaydırmasın: levha yaklaşır, imlecin altı yerinde kalır
  useEffect(() => {
    if (inset) return undefined
    const el = box.current, f = (e) => {
      const s = scene.current; if (!s) return
      e.preventDefault(); hideTip()
      near(s, e.clientX, e.clientY, e.clientX, e.clientY, s.cam.to.zoom * Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.0022)))
    }
    el.addEventListener("wheel", f, { passive: false }); return () => el.removeEventListener("wheel", f)
  }, [box, inset])

  // Klavye: oklar en yakın bayiye atlar, Enter açar
  const [key, setKey] = useState(null)
  const keys = (e) => {
    const s = scene.current, dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (e.key === "Enter" && key) { e.preventDefault(); onPick({ id: key, plate: s.lamp(key)?.plate }); return }
    if (!dir || !s) return
    e.preventDefault()
    const P = (l) => s.cam.project(l.cx, l.cy, 0), open = s.field.L.filter((l) => l.on && l.off < 0.5), from = key && s.lamp(key) ? P(s.lamp(key)) : { x: w * 0.3, y: h * 0.5 }
    const next = open.filter((l) => l.id !== key).map((l) => { const p = P(l), dx = p.x - from.x, dy = p.y - from.y, on = dx * dir[0] + dy * dir[1], side = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]); return { l, s: on > 1 ? on + side * 2.2 : Infinity } }).sort((a, b) => a.s - b.s)[0]
    if (next?.s < Infinity) { setKey(next.l.id); const hit = { id: next.l.id, plate: next.l.plate }; s.hover = hit; s.wake(); tell(hit, e); onStep?.(next.l) }
  }
  const all = useMemo(() => [...(tags ?? []), ...news], [tags, news])
  const where = (t) => (s) => { const [k, id] = t.at.split(":"); if (k === "bayi") return s.tip(id); if (k === "merkez") { const q = s.hq(); return [q[0], q[1], q[2] + 0.28] } const x = X(t.xy[0]), y = Y(t.xy[1]); return [x, y, s.high(x, y) + 0.02] }
  return (
    <div ref={box} className="ag-levha" data-grab={grab || undefined} tabIndex={0} role="application" aria-label={label} onKeyDown={keys} onBlur={() => { setKey(null); hideTip(); if (scene.current) scene.current.hover = null }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => { hideTip(); if (!drag.current) scene.current?.point(null) }} onDoubleClick={(e) => { const s = scene.current, c = s.cam, hit = s.pick(...spot(e)); Object.assign(c.to, { az: c.home.az, tilt: c.home.tilt }, !hit?.id && !hit?.plate && { zoom: 1, x: c.home.x, y: c.home.y }); s.wake() }}>
      <canvas ref={cv} aria-hidden="true" />
      <span className="ag-hq" aria-hidden="true" ref={(el) => scene.current?.tag("hq", el, (s) => s.hq())}><Orb size={inset ? 18 : phone ? 22 : 30} /></span>
      {all.map((t) => <span key={t.key} className="ag-tag" data-kind={t.kind} ref={(el) => scene.current?.tag(t.key, el, where(t))}><i>{t.text}{t.note && <small>{t.note}</small>}</i></span>)}
    </div>
  )
}
