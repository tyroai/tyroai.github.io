// Tezgâh: afişler 72 ipliğin üstüne gerili. Gövdeden tut kaydır, ucundan tut uzat; boş yere çiz, yeni afiş doğar.
import { useEffect, useMemo, useRef, useState } from "react"
import Add01Icon from "@hugeicons/core-free-icons/Add01Icon"
import ScissorsIcon from "@hugeicons/core-free-icons/ScissorsIcon"
import { clamp, day, hideTip, Icon, month, num, Orb, pct, showTip, tipBox, useReveal, useSize, useTheme } from "@tyro/ui"
import { artUrl } from "../art/index.jsx"
import { Mark, pal } from "../brand/index.js"
import { Banner } from "../cards/index.jsx"
import { audience, brand, campaignTotals, PHASE } from "../state/index.js"
import { at as dateAt, feasts, layered, loose, months, n, runs, spill, threads } from "./Campaign.model.js"
import { paintBack, paintLoose } from "./Campaign.paint.js"

const STEP = 60, up = (v) => Math.max(STEP, Math.ceil(v / STEP) * STEP)
const art = (o) => { try { return artUrl(o) } catch { return "" } }
/** Tek afiş: iplik öbekleri ayrı parça, sanat aynı */
function Poster({ c, blocks, box, free, vert, row, dark, on, dim, z, handlers, light }) {
  const p = pal(c.palette, dark), big = blocks.reduce((m, r) => (r[1] - r[0] > m[1] - m[0] ? r : m), blocks[0]), long = box.t1 - box.t0
  return (
    <div className="sgc-poster" data-id={c.id} data-phase={c.phase} data-on={on || undefined} data-dim={dim || undefined} data-vert={vert || undefined} style={{ zIndex: z, ...(vert ? { top: box.t0, height: long } : { left: box.t0, width: long }), "--a": p.accent, "--ink": p.ink, "--g": p.ground }} {...handlers}>
      {blocks.map((r, i) => {
        const main = r === big, q0 = box.c0 + r[0] * row, len = (r[1] - r[0]) * row, W = vert ? len : long, H = vert ? long : len, url = art({ kind: c.art, seed: c.seed, palette: c.palette, w: up(W) * 2, h: up(H) * 2, dark, quiet: { x: 0, y: 0, w: 1, h: Math.min(0.34, 96 / Math.max(H, 1)) } })
        return (
          <button key={i} type="button" className="sgc-cloth" data-light={main ? light : undefined} tabIndex={main ? 0 : -1} aria-label={`${c.title}, ${PHASE[c.phase]}, ${day(c.start)} – ${day(c.end)}`} style={{ ...(vert ? { left: q0, width: len } : { top: q0, height: len }), "--row": `${row}px`, "--url": `url("${url}")` }}>
            {main && vert && W <= 56 && W > 20 && H > 90 && <b data-turn="" style={{ fontSize: Math.min(15, W / 2.4) }}>{c.title}</b>}
            {main && Math.min(W, free) > 56 && H > 22 && <b style={{ fontSize: clamp(Math.min(Math.min(W, free) / 6.6, H / 3.2), 11, 22), ...(free < W ? { right: "auto", width: free } : null) }}>{c.title}</b>}
          </button>
        )
      })}
      <i className="sgc-edge" data-e="a" /><i className="sgc-edge" data-e="b" />
    </div>
  )
}

export function Loom({ stamp, range, phone, pickedId, onPick, onMove, onDraw, onCut, onHoliday, feast, narrow, top, bottom }) {
  const [ref, { w: full, h: tall }] = useSize(), [probe, { h: seen }] = useSize(), [theme] = useTheme(), dark = theme === "dark", back = useRef(null), over = useRef(null), ghost = useRef(null), grow = useReveal(1100, full > 0 ? 1 : 0, 150)
  const w = narrow ? full - 432 : full, vert = phone, [pan, setPan] = useState(0), a = range.a + pan, b = range.b + pan
  const loom = useMemo(() => threads(), []), N = loom.ids.length
  const H = vert ? 210 + (range.b - range.a) * (range.id === "ay" ? 22 : range.id === "yil" ? 4 : 8.4) + 170 : seen
  // Ölçü: t zaman ekseni, c iplik ekseni
  const G = useMemo(() => { const t0 = vert ? 196 : 66, t1 = vert ? H - 170 : w, c0 = vert ? 46 : top, c1 = vert ? w - 62 : H - bottom - 92, k1 = vert ? w - 8 : H - bottom - 6, per = (t1 - t0) / (b - a); return { t0, t1, c0, c1, k1, per, row: (c1 - c0) / N, X: (d) => t0 + (d - a) * per, D: (t) => a + (t - t0) / per } }, [vert, w, H, a, b, top, bottom, N])
  const list = useMemo(() => layered().map((c) => ({ c, blocks: runs(c.id, loom.at), s: n(c.start), e: n(c.end) })), [stamp, loom])
  const spills = useMemo(() => list.map(({ c }) => ({ id: c.id, palette: c.palette, title: c.title, pts: spill(c.id) })), [list]), peak = useMemo(() => Math.max(0, ...spills.flatMap((q) => q.pts.map((x) => x.v))), [spills])
  const tails = useMemo(() => loose().map((l) => ({ ...l, endDay: n(l.end) })), [stamp]), ok = w > 100 && H > 300
  useEffect(() => { if (ok) paintBack(back.current, { w: full, h: H, vert, ...G, a, b, spills, top: peak, on: pickedId, grow }, dark) }, [full, H, G, spills, peak, pickedId, grow, dark, ok]) // eslint-disable-line
  useEffect(() => { if (ok) paintLoose(over.current, { w: full, h: H, vert, ...G, loose: tails, at: loom.at }, dark) }, [full, H, G, tails, dark, ok]) // eslint-disable-line
  useEffect(() => () => hideTip(), [])

  /** Başlığın görünen eni: üstüne binen afişin başladığı yere kadar */
  const bare = (it, i) => { if (vert) return Infinity; const main = it.blocks.reduce((m, r) => (r[1] - r[0] > m[1] - m[0] ? r : m)); let t = Infinity; for (const o of list.slice(i + 1)) if (o.s > it.s && o.s <= it.e && o.blocks.some((r) => r[0] < main[0] + 12 && r[1] > main[0])) t = Math.min(t, G.X(o.s) - G.X(it.s)); return t }

  // ── Sürükleme: yalnız o afişin yeri değişir, sayfa yeniden çizilmez ──
  const g = useRef(null), local = (e) => { const r = ref.current.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return vert ? { t: y, q: x } : { t: x, q: y } }
  const can = (c) => ({ body: c.phase === "planned" || c.phase === "draft", a: c.phase === "planned" || c.phase === "draft", b: c.phase !== "ended" })
  const say = (el, s, e) => { ghostText(el, `${day(dateAt(s))} – ${day(dateAt(e))}`) }
  const ghostText = (el, t) => { let k = el.querySelector(".sgc-when"); if (!k) { k = document.createElement("span"); k.className = "sgc-when ty-tab"; el.append(k) } k.textContent = t }
  const grab = (e, it) => {
    if (e.button) return
    const edge = e.target.closest(".sgc-edge")?.dataset.e, c = can(it.c), mode = edge ? (c[edge] ? edge : null) : c.body ? "body" : null
    hideTip()
    g.current = { it, mode, p: local(e), el: e.currentTarget, s: it.s, e: it.e, moved: false, touch: e.pointerType === "touch" }
    if (mode && (!g.current.touch || pickedId === it.c.id)) e.currentTarget.setPointerCapture(e.pointerId)
  }
  const pull = (e) => {
    const k = g.current; if (!k || !k.mode || k.draw || (k.touch && pickedId !== k.it.c.id)) return
    const d = Math.round((local(e).t - k.p.t) / G.per); if (!k.moved && Math.abs(local(e).t - k.p.t) < 4) return
    k.moved = true; k.el.dataset.drag = ""
    const live = k.it.c.phase === "live"
    k.s = k.mode === "b" ? k.it.s : k.mode === "a" ? Math.min(k.it.s + d, k.it.e - 1) : k.it.s + d; k.e = k.mode === "a" ? k.it.e : Math.max(k.it.e + d, (live ? 0 : k.s) + (live ? 0 : 1))
    if (k.mode === "body") k.e = k.it.e + d
    k.el.style[vert ? "top" : "left"] = `${G.X(k.s)}px`; k.el.style[vert ? "height" : "width"] = `${G.X(k.e + 1) - G.X(k.s)}px`; say(k.el, k.s, k.e)
  }
  const drop = (e) => {
    const k = g.current; g.current = null; if (!k || k.draw) return
    delete k.el.dataset.drag; k.el.querySelector(".sgc-when")?.remove()
    const back = () => { k.el.style[vert ? "top" : "left"] = `${G.X(k.it.s)}px`; k.el.style[vert ? "height" : "width"] = `${G.X(k.it.e + 1) - G.X(k.it.s)}px` }
    if (e.type === "pointercancel" || (!k.moved && e.type === "pointerup" && k.touch && e.pointerType !== "touch")) { back(); return }
    if (!k.moved) { onPick(k.it.c.id); return }
    if (k.s === k.it.s && k.e === k.it.e) { back(); return }
    onMove(k.it.c.id, { start: dateAt(k.s), end: dateAt(k.e) })
  }
  const esc = (e) => { if (e.key !== "Escape" || !g.current) return; e.preventDefault(); e.stopPropagation(); if (g.current.draw) { g.current = null; ghost.current.style.display = "none" } else drop({ type: "pointercancel" }) }
  useEffect(() => { window.addEventListener("keydown", esc, true); return () => window.removeEventListener("keydown", esc, true) })
  const keys = (e, it) => {
    const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key], c = can(it.c); if (!d || !(e.shiftKey ? c.b : c.body)) { if (e.key === "Enter") { e.preventDefault(); onPick(it.c.id) } return }
    e.preventDefault(); const end = it.e + d; if (e.shiftKey && end < Math.max(it.s, it.c.phase === "live" ? 0 : -999)) return
    onMove(it.c.id, { start: dateAt(it.s + (e.shiftKey ? 0 : d)), end: dateAt(end) })
  }
  const tip = (e, { c }) => { if (g.current || e.pointerType === "touch") return; const t = campaignTotals(c.id), r = ref.current.getBoundingClientRect(), y = vert ? e.clientY : r.top + G.c0 + 6; showTip(e.clientX, y, <div className="sgc-tip"><Banner campaign={c} dark={dark} /><div><span>{day(c.start)} – {day(c.end)}</span><span>{audience(c.id).length} kişi</span>{t.sent > 0 && <b>{pct(t.rate, 2)}</b>}</div></div>) }

  // ── Boş yere çiz: gün × şirket ──
  const start = (e) => { if (e.button || e.pointerType === "touch" || e.target.closest("button, .sgc-poster")) return; const p = local(e); if (p.q < G.c0 || p.q > G.c1 || p.t < G.X(0)) return; g.current = { draw: true, p }; e.currentTarget.setPointerCapture(e.pointerId) }
  const stretch = (e) => {
    const k = g.current; if (!k?.draw) { spillTip(e); return }
    const q = local(e), s = Math.max(1, Math.floor(G.D(Math.min(k.p.t, q.t)))), en = Math.max(s + 1, Math.floor(G.D(Math.max(k.p.t, q.t)))), lo = (Math.min(k.p.q, q.q) - G.c0) / G.row, hi = (Math.max(k.p.q, q.q) - G.c0) / G.row, firms = loom.firms.filter((f) => f.from < hi && f.to > lo)
    if (Math.abs(q.t - k.p.t) < 6 || !firms.length) return
    const c0 = G.c0 + firms[0].from * G.row, c1 = G.c0 + firms[firms.length - 1].to * G.row, t0 = G.X(s), t1 = G.X(en + 1), el = ghost.current
    Object.assign(k, { s, en, firms: firms.length === loom.firms.length ? [] : firms.map((f) => f.id) })
    Object.assign(el.style, vert ? { display: "block", left: `${c0}px`, width: `${c1 - c0}px`, top: `${t0}px`, height: `${t1 - t0}px` } : { display: "block", top: `${c0}px`, height: `${c1 - c0}px`, left: `${t0}px`, width: `${t1 - t0}px` })
    ghostText(el, `${en - s + 1} gün · ${firms.reduce((x, f) => x + f.to - f.from, 0)} kişi`)
  }
  const finish = () => { const k = g.current; if (!k?.draw) return; g.current = null; ghost.current.style.display = "none"; if (k.s) onDraw({ start: dateAt(k.s), end: dateAt(k.en), target: { companies: k.firms, depts: [] } }) }
  const spillTip = (e) => {
    const p = local(e); if (e.target.closest(".sgc-poster")) return
    if (p.q < G.c1 || p.q > G.k1 + 4 || p.t > G.X(1)) { if (spillTip.on) hideTip(); spillTip.on = false; return }
    const d = Math.floor(G.D(p.t)), rows = spills.map((q) => ({ q, x: q.pts.find((x) => x.d === d) })).filter((r) => r.x); if (!rows.length) return
    const r = ref.current.getBoundingClientRect(); spillTip.on = true
    showTip(vert ? r.left + G.c1 : r.left + G.X(d + 0.5), vert ? e.clientY : r.top + G.c1, tipBox(day(dateAt(d)), rows.map(({ q, x }) => [q.title, num(x.clicks), pal(q.palette, dark).accent])))
  }
  useEffect(() => { const el = ref.current, f = (e) => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); setPan((p) => clamp(p + e.deltaX / G.per, -150 - range.a - 0, 200 - range.b)) }; if (!vert) el.addEventListener("wheel", f, { passive: false }); return () => el.removeEventListener("wheel", f) }, [G, vert, range])
  useEffect(() => setPan(0), [range])
  // Adresten açılan afiş pencerede değilse oraya kay
  useEffect(() => { const it = list.find((x) => x.c.id === pickedId); if (it && !vert && (it.e < a + 4 || it.s > b - 4)) setPan(clamp((it.s + it.e) / 2 - (range.a + range.b) / 2, -150 - range.a, 200 - range.b)) }, [pickedId, range]) // eslint-disable-line

  const feastBox = feast && !feast.campaign && feast.days < b ? { t0: G.X(feast.days - 3), t1: G.X(n(feast.end) + 1) } : null, nowT = G.X(0), side = (t, q) => (vert ? { top: t, left: q } : { left: t, top: q })
  return (
    <div ref={ref} className="sgc-loom" data-light="cizgi" data-vert={vert || undefined} style={vert ? { position: "relative", height: H } : undefined} onPointerDown={start} onPointerMove={stretch} onPointerUp={finish} onPointerCancel={finish} onPointerLeave={() => { hideTip(); spillTip.on = false }}>
      <i ref={probe} className="sgc-probe" /><canvas ref={back} style={{ width: full, height: H }} />
      {ok && <>
        {loom.firms.map((f) => <span key={f.id} className="sgc-firm" data-tip={`${f.name} · ${f.to - f.from}`} style={vert ? { left: G.c0 + f.from * G.row, width: (f.to - f.from) * G.row, top: G.t0 - 30, height: 24 } : { top: G.c0 + f.from * G.row, height: (f.to - f.from) * G.row, left: 22, width: 30 }}><Mark company={f.id} size={Math.min(16, (f.to - f.from) * G.row - 1)} color={pal(brand().companies[f.id].palette, dark).accent} /><i style={vert ? { height: H } : { width: full }} /></span>)}
        {months(a, b).map((m) => { const t = G.X(m.k); return t > (vert ? G.t0 - 4 : 40) && t < (vert ? H - 150 : w - 30) ? <span key={+m.d} className="sgc-month" data-year={m.d.getMonth() === 0 || undefined} style={vert ? { top: t + 4, left: 10 } : { left: t + 6, top: G.k1 + 4 }}>{m.d.getMonth() === 0 ? m.d.getFullYear() : month(m.d)}</span> : null })}
        {feasts(a, b).map((x) => <i key={x.k} className="sgc-feast" data-tip={`${x.name} · ${day(dateAt(x.k))}`} style={side(G.X(x.k + 0.5), vert ? G.c0 - 8 : G.c1 + 5)} />)}
        {feastBox && <button type="button" className="sgc-slot" data-tip={feast.name} aria-label={`${feast.name} afişi hazırla`} onClick={onHoliday} style={vert ? { top: feastBox.t0, height: feastBox.t1 - feastBox.t0, left: G.c0, width: G.c1 - G.c0 } : { left: feastBox.t0, width: feastBox.t1 - feastBox.t0, top: G.c0, height: G.c1 - G.c0 }}><Icon of={Add01Icon} size={16} /></button>}
        <div className="sgc-cloths" style={vert ? { clipPath: `inset(${G.t0 - 8}px 0 120px 0)` } : { maskImage: "linear-gradient(90deg, transparent 54px, #000 96px)", WebkitMaskImage: "linear-gradient(90deg, transparent 54px, #000 96px)" }}>
          {list.filter((it) => it.blocks.length).map((it, i) => <Poster key={it.c.id} c={it.c} blocks={it.blocks} vert={vert} row={G.row} dark={dark} z={i + 1} on={pickedId === it.c.id} dim={!!pickedId && pickedId !== it.c.id} light={`afis-${it.c.id}`} free={bare(it, i)} box={{ t0: G.X(it.s), t1: G.X(it.e + 1), c0: G.c0 }}
            handlers={{ onPointerDown: (e) => { e.stopPropagation(); grab(e, it) }, onPointerMove: (e) => { pull(e); tip(e, it) }, onPointerUp: drop, onPointerCancel: drop, onPointerLeave: () => !g.current && hideTip(), onKeyDown: (e) => keys(e, it) }} />)}
        </div>
        <canvas ref={over} className="sgc-over" data-dim={(pickedId && !tails.some((l) => l.id === pickedId)) || undefined} style={{ width: full, height: H }} />
        {tails.map((l) => { const mid = l.people.map((p) => loom.at.get(p)).sort((x, y) => x - y)[Math.min(1, l.people.length - 1)]; return <button key={l.id} type="button" className="sgc-cut" data-light={`kopmayan-${l.id}`} data-tip={`${l.title} bitti, ${l.people.length} imzada duruyor`} onClick={() => onCut(l)} style={side(Math.max(G.X(l.endDay + 1) + 96, nowT + 80), G.c0 + (mid + 0.5) * G.row)}><Icon of={ScissorsIcon} size={14} /><span className="ty-tab">{l.people.length}</span></button> })}
        <i className="sgc-now" style={vert ? { top: nowT, left: G.c0 - 8, width: G.c1 - G.c0 + 8 } : { left: nowT, top: G.c0 - 12, height: G.c1 - G.c0 + 12 }} />
        <span className="sgc-orb" data-tip="Bugün" style={side(nowT, G.c1 + 5)}><Orb size={phone ? 30 : 36} shadow /></span>
      </>}
      {!ok && <canvas ref={over} hidden />}
      <div ref={ghost} className="sgc-ghost" />
    </div>
  )
}
