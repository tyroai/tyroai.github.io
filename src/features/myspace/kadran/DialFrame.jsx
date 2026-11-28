import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { angS, angleToMinute, pointerAngle, pt } from "./lib/geometry"
import { byId, hhmm } from "./lib/dayModel"
import { DialTip } from "./DialTip"
import { NowPill } from "./NowPill"
import { RING_R } from "./dials/workRing"
import "./dials/frame.css"

const STEP = 5
const DRAG_FROM = 8
// Tutma kuşağı (viewBox birimi): saat yazılarının kenarından (vb'nin %70'i) halkanın 12 birim
// dışına. Ortası (küre, saat yazısı) tutulmaz: orada dokunuş tıklamadır.
const GRIP = 12
const GRIP_IN = 0.7
const ringOf = (face, ctx) => (ctx.workRing && face.workRing ? RING_R : face.r)
// Mesai halkası olmayan yüzde (Jarvis) halka içeride: kuşak halkanın 24 birim içinden başlar.
const innerOf = (face, ctx) => Math.min(face.vb * GRIP_IN, ringOf(face, ctx) - 24)
const outerOf = (face, ctx) => ringOf(face, ctx) + (ctx.workRing && face.workRing ? GRIP : 24)

/**
 * Kuşağın görünmez dokunma alanı: SVG'nin ilk çocuğu (işler üstünde kalır, tıklanır). Mesai halkası
 * kadranın kutusunun dışında çizilir; bu çember olmasa oradaki basış kadrana hiç ulaşmaz.
 */
function placeGrip(svg, face, ctx) {
  let g = svg.querySelector("#kd-grip")
  if (!g) {
    g = document.createElementNS("http://www.w3.org/2000/svg", "circle")
    g.id = "kd-grip"
    g.setAttribute("class", "kd-grip")
    svg.prepend(g)
  }
  const inner = innerOf(face, ctx)
  const outer = outerOf(face, ctx)
  g.setAttribute("r", String((inner + outer) / 2))
  g.setAttribute("stroke-width", String(outer - inner))
}
const BACK_MS = 420

/**
 * Dokunmatikte kadran yalnız tutamağından çevrilir (kalan yüzey sayfayı kaydırır): tutamak mesai
 * halkasının merceğinin üstünde; mercek yoksa (mesai başlamadan, Akıllı yüzde) şimdinin yerinde
 * küçük cam nokta. Yer her çizimden sonra SVG'den okunur (React durumu yok).
 */
function placeKnob(knob, svg, face, ctx) {
  if (!knob || !svg) return
  const lens = svg.querySelector(".wr-lens .wr-l-c")
  let x
  let y
  if (lens) {
    x = +lens.getAttribute("cx")
    y = +lens.getAttribute("cy")
  } else {
    ;[x, y] = pt(ctx.workRing && face.workRing ? RING_R : face.r, angS(ctx.now))
  }
  const k = 50 / face.vb
  knob.style.left = `${(50 + x * k).toFixed(2)}%`
  knob.style.top = `${(50 + y * k).toFixed(2)}%`
  if (lens) delete knob.dataset.bare
  else knob.dataset.bare = ""
}

/**
 * Kadranın çerçevesi — dört yüzün ortak işi: SVG'yi kurar ve çizer (`face.build` / `face.draw`),
 * üstüne gelinen işi vurgular ve ipucunu açar, tıklanan işi panele bildirir (`onPick`), kadranı
 * tutup çevirince günde gezdirir (`onScrub`: 5 dakikalık adım; bırakınca o anda kalır) ve gezinirken
 * içte "Şimdi" kapsülünü gösterir (basınca yumuşakça gerçek saate döner). Çizim React dışında
 * (`lib/svg`): kare başına React durumu yok; geri dönüş animasyonu doğrudan çizer.
 */
export function DialFrame({
  face,
  ctx,
  onScrub,
  scrubEnabled = true,
  onPick,
  onHover,
  highlight = null,
  label,
  children,
}) {
  const wrap = useRef(null)
  const svg = useRef(null)
  const ctxRef = useRef(ctx)
  useLayoutEffect(() => {
    ctxRef.current = ctx
  })
  const [tip, setTip] = useState(null)
  const [dragging, setDragging] = useState(false)
  const dragEnded = useRef(0)
  const back = useRef(0)
  const knob = useRef(null)

  // Yüz değişince baştan kurulur.
  useLayoutEffect(() => {
    const node = svg.current
    if (!node) return
    node.textContent = ""
    face.build(node, ctxRef.current)
    face.draw(node, ctxRef.current)
    placeKnob(knob.current, node, face, ctxRef.current)
    if (scrubEnabled) placeGrip(node, face, ctxRef.current)
  }, [face, scrubEnabled])
  // Her çizim: dakika, gezinme, veri, ayar.
  useLayoutEffect(() => {
    if (!svg.current) return
    face.draw(svg.current, ctx)
    placeKnob(knob.current, svg.current, face, ctx)
    if (scrubEnabled) placeGrip(svg.current, face, ctx)
  }, [face, ctx, scrubEnabled])

  // Dışarıdan vurgu (panelde üstüne gelinen satır ya da tür: kimlik listesi) ya da içeriden
  // (kadranda üstüne gelinen iş).
  const [hoverId, setHoverId] = useState(null)
  const hl = hoverId ?? highlight
  useEffect(() => {
    const node = svg.current
    if (!node) return
    const ids = hl == null ? null : new Set(Array.isArray(hl) ? hl : [hl])
    if (ids?.size) node.dataset.hl = "1"
    else delete node.dataset.hl
    for (const n of node.querySelectorAll("[data-id]"))
      n.classList.toggle("hl", Boolean(ids?.has(n.dataset.id)))
  }, [hl, ctx])

  const show = (id) => {
    setHoverId(id)
    onHover?.(id)
    if (!id || face.ownTip) {
      setTip(null)
      return
    }
    const x = byId(ctxRef.current.model, id)
    const box = wrap.current
    if (!x || !box) return setTip(null)
    const start = "start" in x ? x.start : x.at
    const end = "end" in x ? x.end : x.at
    const mid = end !== start ? (start + end) / 2 : start
    const S = box.clientWidth
    const k = S / (2 * face.vb)
    const [px, py] = face.tipPos ? face.tipPos(x, mid) : pt(face.r, angS(mid))
    setTip({
      item: x,
      left: Math.min(Math.max(S / 2 + px * k, 90), S - 90),
      top: S / 2 + py * k,
    })
  }

  const onOver = (e) => {
    if (dragging) return
    const id = e.target?.dataset?.id
    if (id) show(id)
  }
  const onOut = (e) => {
    if (e.target?.dataset?.id) show(null)
  }
  const onClick = (e) => {
    const id = e.target?.dataset?.id
    if (!id || performance.now() - dragEnded.current < 350) return
    onPick?.(id)
  }

  // Gezinme yalnız kenar kuşağından: saat yazıları, günün halkası, mesai halkası ve yüzde merceği.
  // Kadranın ortası tıklanır, tutulmaz. Parmakla yalnız tutamaktan (mercek): gerisi kaydırır.
  const press = useRef(null)
  const onGrip = (e) => {
    const r = wrap.current.getBoundingClientRect()
    if (!r.width) return false
    const d =
      Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) *
      ((2 * face.vb) / r.width)
    return d >= innerOf(face, ctxRef.current) && d <= outerOf(face, ctxRef.current)
  }
  // Fare halkanın üstündeyken açık el (tutulabilir); durum React'e girmez.
  // Kadranın üstündeki HTML (kürenin menüsü, balon, düğmeler) tutulmaz: çipler kuşağın üstüne
  // düşse de imleç tıklama işaretçisi kalır.
  const overUi = (e) => Boolean(e.target.closest?.("button, a, .in-menu, .in-bubble"))
  const markGrip = (e) => {
    const on = scrubEnabled && e.pointerType === "mouse" && !overUi(e) && onGrip(e)
    if (on !== (wrap.current.dataset.grip === "")) {
      if (on) wrap.current.dataset.grip = ""
      else delete wrap.current.dataset.grip
    }
  }
  const toMinute = (e) => {
    const r = wrap.current.getBoundingClientRect()
    const ang = pointerAngle(e.clientX, e.clientY, r.left + r.width / 2, r.top + r.height / 2)
    return Math.round(angleToMinute(ang) / STEP) * STEP
  }
  const onDown = (e) => {
    if (!scrubEnabled || e.button || overUi(e)) return
    // Parmakla yalnız tutamaktan: kadranın geri kalanında dokunuş sayfayı kaydırır.
    const knobHit = Boolean(e.target.closest(".kd-knob"))
    if (e.pointerType === "touch" ? !knobHit : !knobHit && !onGrip(e)) return
    press.current = { x: e.clientX, y: e.clientY, id: e.pointerId, drag: false }
  }
  const onMove = (e) => {
    const p = press.current
    if (!p) return markGrip(e)
    if (!p.drag && Math.hypot(e.clientX - p.x, e.clientY - p.y) < DRAG_FROM) return
    if (!p.drag) {
      p.drag = true
      wrap.current.setPointerCapture?.(e.pointerId)
      setDragging(true)
      setTip(null)
      setHoverId(null)
      onHover?.(null)
    }
    const m = toMinute(e)
    if (m !== ctxRef.current.now || ctxRef.current.scrubbing === false) onScrub?.(m)
  }
  const onUp = () => {
    if (press.current?.drag) {
      dragEnded.current = performance.now()
      setDragging(false)
    }
    press.current = null
  }

  // "Şimdi": gerçek saate yumuşak dönüş (kübik yavaşlayan, 420 ms); azaltılmış harekette anında.
  const backToNow = () => {
    cancelAnimationFrame(back.current)
    const from = ctxRef.current.now
    const to = ctxRef.current.real
    if (ctxRef.current.reduce || Math.abs(to - from) < 2) return onScrub?.(null)
    const t0 = performance.now()
    const step = (t) => {
      const k = Math.min(1, (t - t0) / BACK_MS)
      const eased = 1 - Math.pow(1 - k, 3)
      if (k < 1 && svg.current) {
        const c = { ...ctxRef.current, now: from + (to - from) * eased }
        face.draw(svg.current, c)
        placeKnob(knob.current, svg.current, face, c)
        back.current = requestAnimationFrame(step)
      } else onScrub?.(null)
    }
    back.current = requestAnimationFrame(step)
  }
  useEffect(() => () => cancelAnimationFrame(back.current), [])

  const vb = face.vb
  return (
    <div
      ref={wrap}
      className="kd-dial"
      data-face={face.id}
      data-scrub={scrubEnabled ? "" : undefined}
      data-dragging={dragging ? "" : undefined}
      data-wring={ctx.workRing && face.workRing ? "" : undefined}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={() => delete wrap.current?.dataset.grip}
    >
      <div className="kd-face" aria-hidden="true" />
      <svg
        ref={svg}
        className="kd-svg"
        viewBox={`${-vb} ${-vb} ${vb * 2} ${vb * 2}`}
        role="img"
        aria-label={label}
        onPointerOver={onOver}
        onPointerOut={onOut}
        onClick={onClick}
      />
      {typeof children === "function" ? children({ hoverId: hl, dragging }) : children}
      {scrubEnabled && <span ref={knob} className="kd-knob" aria-hidden="true" />}
      <DialTip tip={tip} />
      {ctx.scrubbing && (
        <NowPill
          time={hhmm(ctx.real)}
          future={ctx.now > ctx.real}
          y={face.pill(ctx)}
          vb={vb}
          onBack={backToNow}
        />
      )}
    </div>
  )
}
