// Afiş duvarı: bugün, duvarı boydan boya kesen cam merdane. Sağı asılı afişler, solu onların sonucu.
// Kâğıdı tut kaydır, ucundan tut uzat; boş raya çiz, yeni afiş doğar.
import { useEffect, useMemo, useRef, useState } from "react"
import Add01Icon from "@hugeicons/core-free-icons/Add01Icon"
import ScissorsIcon from "@hugeicons/core-free-icons/ScissorsIcon"
import { clamp, day, hideTip, Icon, month, num, Orb, pct, showTip, tipBox, useSize, useTheme } from "@tyro/ui"
import { pal } from "../brand/index.js"
import { Banner } from "../cards/index.jsx"
import { audience, campaigns, campaignTotals } from "../state/index.js"
import { at as dateAt, feasts, loose, months, n, pack, spill } from "./Campaign.model.js"
import { paintLoose, paintWall } from "./Campaign.paint.js"
import { Poster } from "./Campaign.poster.jsx"

const PER = { ay: 22, ceyrek: 9.4, yil: 3.4 }, GAP = 20, ROLL = 18

export function Wall({ stamp, range, phone, pickedId, onPick, onMove, onDraw, onCut, onHoliday, feast, narrow, top, bottom }) {
  const [ref, { w: full }] = useSize(), [probe, { h: seen }] = useSize(), [theme] = useTheme(), dark = theme === "dark", back = useRef(null), over = useRef(null), ghost = useRef(null)
  const w = narrow ? full - 432 : full, vert = phone, [pan, setPan] = useState(0), a = range.a + pan, b = range.b + pan, pad = feast && !feast.campaign ? feast : null
  const H = vert ? 148 + (range.b - range.a) * PER[range.id] + 190 : seen
  const rails = useMemo(() => pack([...campaigns().map((c) => ({ id: c.id, s: n(c.start), e: n(c.end) })), ...(pad ? [{ id: "bayram", s: pad.days - 4, e: n(pad.end) }] : [])]), [stamp, pad?.days]) // eslint-disable-line
  // Ölçü: t zaman ekseni, q raylar
  const G = useMemo(() => {
    const t0 = vert ? 148 : 0, t1 = vert ? H - 190 : w, c0 = vert ? 46 : top, c1 = vert ? w - 12 : H - bottom - 44, per = (t1 - t0) / (b - a), k = rails.lanes, gap = vert ? 12 : GAP, lane = (c1 - c0 - gap * (k - 1)) / k
    return { t0, t1, c0, c1, per, vert, lane, X: (d) => t0 + (d - a) * per, D: (t) => a + (t - t0) / per, rail: (i) => [c0 + i * (lane + gap), c0 + i * (lane + gap) + lane], reach: per * (b > 0 ? b : 1) }
  }, [vert, w, H, a, b, top, bottom, rails.lanes])
  const list = useMemo(() => campaigns().map((c) => { const [q0, q1] = G.rail(rails.of.get(c.id)); return { c, s: n(c.start), e: n(c.end), q0, q1, reach: (vert ? 0.76 : 0.5) + (vert ? 0.24 : 0.5) * Math.sqrt(audience(c.id).length / 72), pts: spill(c.id) } }), [stamp, rails, G]) // eslint-disable-line
  const peak = useMemo(() => Math.max(1, ...list.flatMap((q) => q.pts.map((x) => x.v))), [list]), ok = w > 100 && H > 300, g2 = useMemo(() => ({ ...G, peak }), [G, peak])
  const tails = useMemo(() => loose().map((l) => { const it = list.find((x) => x.c.id === l.id), c = (it.q1 - it.q0) * 0.1; return { ...l, endDay: n(l.end), q0: it.q0 + c, q1: it.q1 - c * 0.6 } }), [list])
  useEffect(() => { if (ok) paintWall(back.current, { w: full, h: H, ...G, a, b, base: [...Array(rails.lanes).keys()].map((i) => G.rail(i)[vert ? 0 : 1]) }, dark) }, [full, H, G, rails, dark, ok]) // eslint-disable-line
  useEffect(() => { if (ok) paintLoose(over.current, { w: full, h: H, vert, X: G.X, loose: tails }, dark) }, [full, H, G, tails, dark, ok]) // eslint-disable-line
  useEffect(() => () => hideTip(), [])

  // ── Sürükleme: yalnız o afişin yeri değişir, sayfa yeniden çizilmez ──
  const g = useRef(null), local = (e) => { const r = ref.current.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return vert ? { t: y, q: x } : { t: x, q: y } }
  const can = (c) => { const ahead = c.phase === "planned" || c.phase === "draft"; return { body: ahead, a: ahead, b: c.phase !== "ended" } }
  const say = (el, t) => { let k = el.querySelector(".sgc-when"); if (!k) { k = document.createElement("span"); k.className = "sgc-when ty-tab"; el.append(k) } k.textContent = t }
  const place = (el, s, e) => { el.style[vert ? "top" : "left"] = `${G.X(s)}px`; el.style[vert ? "height" : "width"] = `${G.X(e + 1) - G.X(s)}px` }
  const grab = (e, it) => {
    if (e.button) return
    const edge = e.target.closest(".sgc-edge")?.dataset.e, c = can(it.c), mode = edge ? (c[edge] ? edge : null) : c.body ? "body" : null
    hideTip()
    const k = (g.current = { it, mode, p: local(e), el: e.currentTarget, s: it.s, e: it.e, moved: false, touch: e.pointerType === "touch" })
    if (mode && !k.touch) k.el.setPointerCapture(e.pointerId)
    // Parmakla: kısa basılı tutunca kalkar, yoksa sayfa kayar
    else if (mode) k.timer = setTimeout(() => { if (g.current === k) { k.armed = true; k.el.dataset.drag = ""; navigator.vibrate?.(8) } }, 240)
  }
  const pull = (e) => {
    const k = g.current; if (!k || !k.mode || k.draw || (k.touch && !k.armed)) return
    const px = local(e).t - k.p.t, d = Math.round(px / G.per); if (!k.moved && Math.abs(px) < 4) return
    k.moved = true; k.el.dataset.drag = ""
    const low = k.it.c.phase === "live" ? 0 : k.it.s + 1
    k.s = k.mode === "b" ? k.it.s : k.mode === "a" ? Math.min(k.it.s + d, k.it.e - 1) : k.it.s + d
    k.e = k.mode === "a" ? k.it.e : k.mode === "b" ? Math.max(k.it.e + d, low) : k.it.e + d
    place(k.el, k.s, k.e); say(k.el, `${day(dateAt(k.s))} – ${day(dateAt(k.e))}`)
  }
  const drop = (e) => {
    const k = g.current; g.current = null; if (!k || k.draw) return
    clearTimeout(k.timer); delete k.el.dataset.drag; k.el.querySelector(".sgc-when")?.remove()
    const off = e.type === "pointercancel"
    if (!off && !k.moved) { onPick(k.it.c.id); return }
    if (off || (k.s === k.it.s && k.e === k.it.e)) { place(k.el, k.it.s, k.it.e); return }
    onMove(k.it.c.id, { start: dateAt(k.s), end: dateAt(k.e) })
  }
  const esc = (e) => { if (e.key !== "Escape" || !g.current) return; e.preventDefault(); e.stopPropagation(); if (g.current.draw) { g.current = null; ghost.current.style.display = "none" } else drop({ type: "pointercancel" }) }
  useEffect(() => { window.addEventListener("keydown", esc, true); return () => window.removeEventListener("keydown", esc, true) })
  const keys = (e, it) => {
    const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key], c = can(it.c); if (!d || !(e.shiftKey ? c.b : c.body)) { if (e.key === "Enter") { e.preventDefault(); onPick(it.c.id) } return }
    e.preventDefault(); const end = it.e + d; if (e.shiftKey && end < Math.max(it.s, it.c.phase === "live" ? 0 : -999)) return
    onMove(it.c.id, { start: dateAt(it.s + (e.shiftKey ? 0 : d)), end: dateAt(end) })
  }
  // İpucu: solda o günün tıklaması, sağda afişin kendisi
  const tip = (e, { c, pts, q0 }) => {
    if (g.current || e.pointerType === "touch") return
    const d = Math.floor(G.D(local(e).t)), x = d <= 0 && pts.find((z) => z.d === d), r = ref.current.getBoundingClientRect(), y = vert ? e.clientY : r.top + q0 + 4
    if (x) { showTip(e.clientX, vert ? y : e.clientY - 8, tipBox(day(dateAt(d)), [[c.title, `${num(x.clicks)} tık`, pal(c.palette, dark).accent]])); return }
    const t = campaignTotals(c.id); showTip(e.clientX, y, <div className="sgc-tip"><Banner campaign={c} dark={dark} /><div><span>{day(c.start)} – {day(c.end)}</span><span>{audience(c.id).length} kişi</span>{t.sent > 0 && <b>{pct(t.rate, 2)}</b>}</div></div>)
  }

  // ── Boş raya çiz ──
  const start = (e) => { if (e.button || e.pointerType === "touch" || e.target.closest("button, .sgc-poster")) return; const p = local(e), i = Math.floor((p.q - G.c0) / (G.lane + GAP)); if (i < 0 || i >= rails.lanes || p.t < G.X(1)) return; g.current = { draw: true, p, rail: G.rail(i) }; e.currentTarget.setPointerCapture(e.pointerId) }
  const stretch = (e) => {
    const k = g.current; if (!k?.draw) return
    const q = local(e); if (Math.abs(q.t - k.p.t) < 6) return
    k.s = Math.max(1, Math.floor(G.D(Math.min(k.p.t, q.t)))); k.en = Math.max(k.s + 1, Math.floor(G.D(Math.max(k.p.t, q.t))))
    Object.assign(ghost.current.style, { display: "block", left: `${G.X(k.s)}px`, width: `${G.X(k.en + 1) - G.X(k.s)}px`, top: `${k.rail[0]}px`, height: `${k.rail[1] - k.rail[0]}px` }); say(ghost.current, `${k.en - k.s + 1} gün`)
  }
  const finish = () => { const k = g.current; if (!k?.draw) return; g.current = null; ghost.current.style.display = "none"; if (k.s) onDraw({ start: dateAt(k.s), end: dateAt(k.en), target: { companies: [], depts: [] } }) }
  useEffect(() => { const el = ref.current, f = (e) => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); setPan((p) => clamp(p + e.deltaX / G.per, -150 - range.a, 200 - range.b)) }; if (!vert) el.addEventListener("wheel", f, { passive: false }); return () => el.removeEventListener("wheel", f) }, [G, vert, range]) // eslint-disable-line
  useEffect(() => setPan(0), [range])
  // Afiş parmakta kalkmışken sayfa kaymasın
  useEffect(() => { const el = ref.current, f = (e) => { if (g.current?.armed) e.preventDefault() }; el.addEventListener("touchmove", f, { passive: false }); return () => el.removeEventListener("touchmove", f) }, []) // eslint-disable-line
  // Adresten açılan afiş pencerede değilse oraya kay
  useEffect(() => { const it = list.find((x) => x.c.id === pickedId); if (it && !vert && (it.e < a + 4 || it.s > b - 4)) setPan(clamp((it.s + it.e) / 2 - (range.a + range.b) / 2, -150 - range.a, 200 - range.b)) }, [pickedId, range]) // eslint-disable-line

  const side = (t, q) => (vert ? { top: t, left: q } : { left: t, top: q }), box = (t0, t1, q0, q1) => (vert ? { top: t0, height: t1 - t0, left: q0, width: q1 - q0 } : { left: t0, width: t1 - t0, top: q0, height: q1 - q0 }), nowT = G.X(0), slot = pad && pad.days - 3 < b ? box(G.X(pad.days - 3), G.X(n(pad.end) + 1), ...G.rail(rails.of.get("bayram"))) : null
  const lit = list.filter((it) => it.c.phase === "live"), at = clamp(nowT / (vert ? H : w || 1), 0, 1) * 100
  return (
    <div ref={ref} className="sgc-wall" data-light="cizgi" data-vert={vert || undefined} style={{ ...(vert ? { position: "relative", height: H } : null), "--now": `${at}%`, "--r": `${ROLL}px` }} onPointerDown={start} onPointerMove={stretch} onPointerUp={finish} onPointerCancel={finish} onPointerLeave={hideTip}>
      <i ref={probe} className="sgc-probe" /><canvas ref={back} style={{ width: full, height: H }} />
      {ok && <>
        {months(a, b).map((m) => { const t = G.X(m.k); return t > (vert ? G.t0 - 4 : 20) && t < (vert ? H - 170 : w - 30) ? <span key={+m.d} className="sgc-month" data-year={m.d.getMonth() === 0 || undefined} style={vert ? { top: t + (Math.abs(t - nowT) < 24 ? 24 : 4), left: 10 } : { left: t + (Math.abs(t - nowT) < 24 ? 28 : 6), top: G.c1 + 30 }}>{m.d.getMonth() === 0 ? m.d.getFullYear() : month(m.d)}</span> : null })}
        {feasts(a, b).map((x) => <i key={x.k} className="sgc-feast" data-tip={`${x.name} · ${day(dateAt(x.k))}`} style={side(G.X(x.k + 0.5), vert ? G.c0 - 10 : G.c1 + 20)} />)}
        <div className="sgc-run" key={range.id}>
          {slot && <button type="button" className="sgc-slot" data-light="bayram" data-tip={pad.name} aria-label={`${pad.name} afişi hazırla`} onClick={onHoliday} style={slot}><Icon of={Add01Icon} size={16} /></button>}
          {list.filter((it) => it.e > a - 2 && it.s < b + 2).map((it) => <Poster key={it.c.id} it={it} g={g2} dark={dark} on={pickedId === it.c.id} dim={!!pickedId && pickedId !== it.c.id} light={`afis-${it.c.id}`}
            handlers={{ onPointerDown: (e) => { e.stopPropagation(); grab(e, it) }, onPointerMove: (e) => { pull(e); tip(e, it) }, onPointerUp: drop, onPointerCancel: drop, onPointerLeave: () => !g.current && hideTip(), onKeyDown: (e) => keys(e, it) }} />)}
        </div>
        {nowT > -40 && nowT < (vert ? H : w) + 40 && <>
          <i className="sgc-roll" style={vert ? { top: nowT, left: G.c0 - 20, width: G.c1 - G.c0 + 32 } : { left: nowT, top: G.c0 - 18, height: G.c1 - G.c0 + 44 }}>{lit.map((it) => <i key={it.c.id} style={{ "--a": pal(it.c.palette, dark).accent, ...(vert ? { left: it.q0 - G.c0 + 20, width: (it.q1 - it.q0) * it.reach } : { top: it.q1 - (it.q1 - it.q0) * it.reach - G.c0 + 18, height: (it.q1 - it.q0) * it.reach }) }} />)}</i>
          <canvas ref={over} className="sgc-over" data-dim={(pickedId && !tails.some((l) => l.id === pickedId)) || undefined} style={{ width: full, height: H }} />
          {tails.map((l) => <button key={l.id} type="button" className="sgc-cut" data-light={`kopmayan-${l.id}`} data-tip={`${l.title} bitti, ${l.people.length} imzada duruyor`} onClick={() => onCut(l)} style={vert ? { top: nowT + 46, left: (l.q0 + l.q1) / 2, translate: "-50% -50%" } : side(nowT - 70, l.q0 - 4)}><Icon of={ScissorsIcon} size={14} /><span className="ty-tab">{l.people.length}</span></button>)}
          <span className="sgc-orb" data-tip="Bugün" style={side(nowT, vert ? G.c0 - 22 : G.c1 + 24)}><Orb size={phone ? 32 : 42} shadow /></span>
        </>}
      </>}
      {(!ok || nowT <= -40 || nowT >= (vert ? H : w) + 40) && <canvas ref={over} hidden />}
      <div ref={ghost} className="sgc-ghost" />
    </div>
  )
}
