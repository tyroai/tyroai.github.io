// Dokuma: motoru React'e bağlar. İşaretçi, klavye, adlar, kabarma etiketleri ve ışık hedefleri burada.
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react"
import { Orb, clamp, hideTip, isCalm, lightTarget, showTip, tipBox, usePhone, useSize, useTheme } from "@tyro/ui"
import { MEMBER, NOW, PHASES, PORTFOLIO, PROJECT, SKILLS, TEAM, WEEKS, at, derive, now, openPerson, view, when, yarn } from "../state/index.js"
import { Body, puff } from "./body.js"
import { dance, ghostsOf } from "./dance.js"
import { Loom } from "./engine.js"
import { Hold, grabPart } from "./hold.js"
import { OPEN, personOf, rowOf, spread } from "./layout.js"
import { Loupe, useLoupe } from "./Loupe.jsx"
import { useTouch } from "./useTouch.js"

const pc = (v) => `%${Math.round(v * 100)}`
const span = (w, n) => `${when(w * 7)} – ${when((w + n - 1) * 7 + 4)}`
const Name = ({ id, hot, end, set, onOpen, onOver }) => { const t = MEMBER.get(id); return <button ref={set} type="button" className="pl-name" data-hot={hot || undefined} data-in={end} aria-label={t.name} onClick={() => onOpen(id)} onPointerEnter={(e) => e.pointerType !== "touch" && onOver(t.i)} onPointerLeave={(e) => e.pointerType !== "touch" && onOver(null)}>{t.first}</button> }

export const Weave = forwardRef(function Weave({ D, rows, bulges, look, pr, solo, finish, preview, onPick, onPreview, onStep, onLive, busy }, api) {
  const [box, { w, h }] = useSize(), cv = useRef(null), eng = useRef(null), orb = useRef(null), els = useRef(new Map()), tags = useRef(new Map()), heads = useRef(new Map()), names = useRef(new Map()), note = useRef(null), hold = useRef(null), show = useRef(null), down = useRef(null)
  const [theme] = useTheme(), phone = usePhone(), [hint, setHint] = useState(null), [far, setFar] = useState(0)
  const tell = useCallback((h) => { setHint(h); onLive(h?.D ?? null) }, []) // eslint-disable-line -- elde tutulan planın kabarmaları sayfaya da gider

  // ── Motor
  useEffect(() => {
    const e = eng.current = new Loom(cv.current, {
      step: (_, ms) => { const a = hold.current?.tick(ms), b = show.current?.tick(ms); return a || b },
      frame: (q) => {
        const i = Math.max(0, Math.min(at(0) - 2, at(Math.ceil(q.cam.t0))))
        // Adlar ve öbek başlıkları satırının hizasında; satırlar sıkışınca hepsi birlikte aralanır
        const rest = (r) => q.yc(r, i) - q.body.U[r * WEEKS + i] * q.k, line = [], slots = new Map(), tops = new Map()
        for (const r of q.body.order) if (q.Y.has(r)) line.push([rest(r), slots, r])
        for (const { g } of heads.current.values()) if (q.Y.has(g.row)) line.push([rest(g.row) - q.pitch(g.row) / 2 - 8, tops, g.row])
        line.sort((m, n) => m[0] - n[0]); spread(line.map((m) => m[0]), q.view?.slim ? 12 : 13.5).forEach((y, j) => line[j][1].set(line[j][2], y))
        names.current = slots
        const put = (el, r, set) => { const y = set.get(r) ?? 0; el.style.visibility = !q.Y.has(r) || y < q.box.top - 22 || y > q.h - q.box.bottom + 24 ? "hidden" : "visible"; el.style.transform = `translateY(${y.toFixed(1)}px) translateY(-50%)`; el.style.opacity = q.A.get(r) ?? 0 }
        for (const [r, el] of els.current) put(el, r, slots)
        for (const { el, g } of heads.current.values()) put(el, g.row, tops)
        q.tags = []
        for (const { el, b } of tags.current.values()) { const r = rowOf(b.p), x = q.x(b.peakW + 0.5), j = at(b.peakW), on = q.Y.has(r) && x > q.box.left + 8 && x < q.w - 24; el.style.visibility = on ? "visible" : "hidden"; if (!on) continue; const v = q.body.V[r * WEEKS + j]; el.style.opacity = q.reveal < 1 ? Math.max(0, Math.min(1, (q.front - x - 60) / 90)) : v > 1.02 ? "" : Math.max(0, Math.min(1, q.body.H[r * WEEKS + j] / 30)); const y = q.yc(r, j) - (b.peak * MEMBER.get(b.p).base * puff(b.peak) * q.k) / 2 - 12; q.tags.push([x - 24, y, x + 24]); el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)` }
        const o = q.mark.orb, nx = q.x(NOW), x = o?.x ?? Math.max(q.box.left, Math.min(q.w - 24, nx)), y = o?.y ?? q.box.top - 30
        orb.current.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`; orb.current.toggleAttribute("data-fly", !!o)
        setFar(nx < q.box.left - 1 ? -1 : nx > q.w ? 1 : 0)
      },
    })
    return () => { e.stop(); hideTip() }
  }, [])
  useEffect(() => { eng.current.tone(theme) }, [theme])
  useEffect(() => { document.fonts?.ready.then(() => eng.current?.draw()) }, [])
  useEffect(() => {
    if (!w) return
    const e = eng.current
    // Eksen, büyük rakamın hemen altında: rakamın boyu kitteki .ty-big ile aynı
    e.resize(w, h, phone ? { left: 66, top: 112, bottom: 142 } : { left: 128, top: Math.round(70 + Math.min(76, Math.max(46, innerWidth * 0.054))), bottom: 70 })
    e.look({ zoom: look.zoom, plan: rows, slim: phone }, !e.view)
    if (!e.body.D) e.weave(D, { snap: true })
  }, [w, h, phone, rows, look.zoom]) // eslint-disable-line
  useEffect(() => {
    const e = eng.current
    if (!e.body.D || e.body.D === D || show.current?.for === D) return
    show.current?.skip(); show.current = null
    if (hold.current) { hold.current = null; tell(null); e.set({ held: null }) }
    e.weave(D, { from: e.landing }); e.landing = null
  }, [D])
  // Önizlemede işi veren ve devralan satırlar
  const ends = useMemo(() => { const m = new Map(); for (const x of preview?.moves ?? []) { if (!m.has(x.from)) m.set(x.from, "from"); if (x.to !== x.from) m.set(x.to, "to") } return m }, [preview])
  const ghosts = useMemo(() => { if (!preview) return null; const b = new Body(); b.weave(derive(preview.state), { snap: true, order: rows.rows.map((r) => r.row) }); return ghostsOf(preview.moves, b) }, [preview, rows])
  useEffect(() => { eng.current.set({ preview: ghosts && { ghosts } }) }, [ghosts])
  useEffect(() => { eng.current.set({ pr, finish }) }, [pr, finish])
  useEffect(() => { eng.current.set({ row: solo ? rowOf(solo) : null }) }, [solo])
  useImperativeHandle(api, () => ({
    /** Uygulanan hesabı oynat; from: önceki durum */
    dance: (b, from, only, done) => {
      const e = eng.current
      if (isCalm()) { done(); return }
      show.current = dance(e, b, { from, only, onStep, onEnd: () => { show.current = null; onStep(null); done() } }); show.current.for = derive(b.state); e.run()
    },
    skip: () => show.current?.skip(), focus: () => box.current?.focus({ preventScroll: true }),
  }), []) // eslint-disable-line

  // ── Işık hedefleri: gerekirse önce satırı görünür kılar
  useEffect(() => {
    const on = (r) => { const b = box.current?.getBoundingClientRect(); return r && b && r.width > 4 ? { left: b.left + r.left, top: b.top + r.top, width: r.width, height: r.height } : null }
    const e = eng.current, seen = (row, a, b) => { if (!e.Yg.has(row)) view.set({ tight: false }); else { e.reveals(row, a, b); return e.rect(row, a, b) } return null }
    const off = [
      lightTarget("bugun", () => on({ left: Math.max(e.box.left, e.x(NOW)) - 20, top: e.box.top - 50, width: 40, height: 40 })),
      // Önerinin iki ucu: ipliğin çıktığı ve konacağı yer · en ağır kabarma
      lightTarget("oneri", () => { const rs = (e.mark.preview?.ghosts ?? []).flatMap((m) => [e.rect(m.row0, m.w0, m.w0 + m.n - 1), e.rect(m.row1, m.w1, m.w1 + m.n - 1)]).filter(Boolean); if (!rs.length) return null; const l = Math.min(...rs.map((r) => r.left)), t = Math.min(...rs.map((r) => r.top)); return on({ left: l, top: t, width: Math.max(...rs.map((r) => r.left + r.width)) - l + 30, height: Math.max(...rs.map((r) => r.top + r.height)) - t }) }),
      lightTarget("kabarma", () => { const b = [...e.body.D.bulges()].filter((x) => x.w1 >= 0).sort((a, c) => c.over - a.over)[0]; return b ? on(seen(rowOf(b.p), b.w0, b.w1)) : null }),
      ...TEAM.map((t) => lightTarget(`kisi-${t.id}`, () => { const b = e.body.D.bulgesOf(t.id).find((x) => x.w1 >= 0), r = seen(t.i, 0, b ? b.w1 + 1 : 8); const l = e.box.left * 0.42; return on(r && { ...r, left: l, width: r.left + r.width - l }) })),
      ...TEAM.map((t) => lightTarget(`kabarma-${t.id}`, () => { const b = e.body.D.bulgesOf(t.id).find((x) => x.w1 >= 0); return b ? on(seen(t.i, b.w0, b.w1)) : null })),
      ...PORTFOLIO.map((p) => lightTarget(`proje-${p.id}`, () => { const s = e.body.strands.filter((x) => x.pr === p.id && x.w + x.n > 0), all = s.length ? s : e.body.strands.filter((x) => x.pr === p.id), one = all.sort((a, b) => b.n * b.pct - a.n * a.pct)[0]; if (one) seen(one.row, Math.max(one.w, one.w + one.n > 0 ? 0 : one.w), one.w + one.n - 1); return on(e.rectOf(p.id)) })),
    ]
    return () => off.forEach((f) => f())
  }, []) // eslint-disable-line

  // ── İşaretçi
  const view = () => box.current.closest(".ty-view") // alçak pencerede kayan sayfa
  const local = (ev) => { const b = box.current.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top] }
  const place = (x, y) => { if (note.current) note.current.style.transform = `translate(${Math.min(x, (eng.current.w ?? 999) - 210)}px, ${y}px)` }
  const lift = useCallback((seg, x, y, wk, whole) => {
    const part = grabPart(eng.current.body.D, seg, wk, whole)
    if (!part) return false
    hideTip(); hold.current = new Hold(eng.current, seg, part, x, y, tell); place(x + 18, y + 20)
    return true
  }, [])
  const drop = (keep) => { const k = hold.current; if (!k) return; hold.current = null; tell(null); if (keep) k.drop(); else k.cancel() }
  const touch = useTouch({ eng, hold, lift, place })
  const loupe = useLoupe({ eng, names, off: () => eng.current.set({ row: solo ? rowOf(solo) : null }) })
  const onDown = (ev) => {
    if (ev.button || busy || ev.target.closest(".pl-loupe")) return
    const [x, y] = local(ev)
    if (loupe.down(ev, x, y)) { box.current.setPointerCapture(ev.pointerId); return }
    if (ev.target.closest("button")) return
    const hit = eng.current.pick(x, y, ev.pointerType === "touch" ? 14 : 3.5), seg = hit?.seg && D.seg(hit.seg.id)
    box.current.setPointerCapture(ev.pointerId); hideTip()
    down.current = { x, y, hit, seg, t0: eng.current.cam.gt, sy: eng.current.sy, cy: ev.clientY, top: view()?.scrollTop, moved: false, shift: ev.shiftKey, touch: ev.pointerType === "touch" }
    if (down.current.touch && seg && hit.w >= 0 && !preview) touch.arm(down.current)
  }
  const onMove = (ev) => {
    const e = eng.current, [x, y] = local(ev), d = down.current
    if (loupe.move(y)) return
    if (hold.current) { hold.current.move(x, y); place(x + 18, y + 20); return }
    if (d) {
      if (!d.moved && Math.hypot(x - d.x, y - d.y) < 5) return
      if (!d.moved) { d.moved = true; touch.disarm(); if (d.seg && d.hit.w >= 0 && !d.touch && !preview && lift(d.seg, d.x, d.y, d.hit.w, d.shift)) return }
      const want = d.sy - (ev.clientY - d.cy), sy = clamp(want, 0, e.syMax)
      e.pan(d.t0 - (x - d.x) / e.px, true); if (e.syMax) e.scroll(sy); if (d.touch && want !== sy && view()) view().scrollTop = d.top + want - sy; return // kumaş bitince sayfa kayar
    }
    if (ev.pointerType === "touch" || busy) return
    const hit = ev.target.closest("button") ? null : e.pick(x, y), s = hit?.seg
    if (s?.id !== e.mark.hover?.id) e.set({ hover: s ? { pr: s.pr, id: s.id } : null })
    box.current.style.cursor = s ? (hit.w >= 0 ? "grab" : "pointer") : ""
    if (s) showTip(ev.clientX, ev.clientY, tipBox(PROJECT.get(s.pr).name, [[s.p ? `${MEMBER.get(s.p).first}, ${SKILLS[s.skill]}` : `Sahipsiz, ${SKILLS[s.skill]}`, `%${s.pct}`, yarn(s.pr)], [PHASES[s.k], span(s.w, s.n)]]))
    else if (hit && hit.row !== OPEN && hit.w >= 0) { const c = D.cell(personOf(hit.row), hit.w); showTip(ev.clientX, ev.clientY, tipBox(`${MEMBER.get(personOf(hit.row)).first}, ${when(hit.w * 7)}`, [[c.away ? "İzinli" : c.over ? "Dolu" : "Boş", c.away ? pc(c.away / c.base) : c.over ? pc(c.v) : `%${Math.round(c.room)}`]])) } else hideTip()
  }
  const onUp = (ev) => {
    if (loupe.up(ev)) return
    const d = down.current; down.current = null; touch.disarm()
    if (hold.current) { drop(ev.type !== "pointercancel"); return }
    if (d && !d.moved) { if (d.seg) onPick(d.seg.pr); else onPick(null) }
  }
  const leave = (ev) => { if (ev.pointerType !== "touch") hideTip(); if (!hold.current) eng.current.set({ hover: null }) } // parmak kalkınca açılan ipucu kalsın
  useEffect(() => {
    const el = box.current, f = (ev) => { const e = eng.current, v = view(), down = ev.deltaY > 0, flat = Math.abs(ev.deltaX) > Math.abs(ev.deltaY); hideTip(); if (!flat && v && (down ? v.scrollTop < v.scrollHeight - v.clientHeight - 1 : v.scrollTop > 1) && (!e.syMax || (down ? e.sy > e.syMax - 1 : e.sy < 1))) return; ev.preventDefault(); if (flat || !e.syMax) e.pan(e.cam.gt + (ev.deltaX + (e.syMax ? 0 : ev.deltaY)) / e.px, true); else e.scroll(e.sy + ev.deltaY) }
    el.addEventListener("wheel", f, { passive: false })
    return () => el.removeEventListener("wheel", f)
  }, [])

  // ── Klavye: oklar gezdirir, Enter tutar ve bırakır, boşluk ipliği parlatır, Esc bırakır
  const say = (c) => { const D = now(), s = c.seg && D.seg(c.seg), p = personOf(c.row), v = p && D.cell(p, c.w).v; tell({ key: true, title: s ? PROJECT.get(s.pr).name : p ? MEMBER.get(p).first : "Sahipsiz", text: s ? `${p ? MEMBER.get(p).first : "Sahipsiz"}, %${s.pct}` : p ? `${pc(v)} dolu` : "", when: when(c.w * 7), grab: !!s && s.w + s.n > 0 }); const e = eng.current; place(e.x(c.w + 1) + 10, e.yc(c.row, at(c.w)) + 16) }
  const cursor = (c) => { eng.current.reveals(c.row, c.w, c.w); eng.current.set({ cursor: c }); say(c) }
  const keys = (ev) => {
    const e = eng.current, k = hold.current, dir = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[ev.key], go = ev.key === "Enter" || ev.key === " "
    if (ev.target !== box.current || busy || (!dir && !go)) return
    ev.preventDefault()
    if (k) { if (dir) { k.step(...dir); place(e.x(k.w + k.n) + 10, e.yc(k.row, at(k.w)) + 10); e.run() } else { const { row, w: w2, seg: { pr: pr2, k: k2 } } = k; drop(true); requestAnimationFrame(() => cursor({ row, w: w2, seg: eng.current.body.strands.find((s) => s.row === row && s.pr === pr2 && s.k === k2 && w2 >= s.w && w2 < s.w + s.n)?.id ?? null })) } return }
    const c = e.mark.cursor ?? { row: bulges[0] ? rowOf(bulges[0].p) : e.body.order[0], w: bulges[0]?.w0 ?? 0, seg: null, first: true }
    const cell = (row, w2) => e.body.strands.filter((s) => s.row === row && w2 >= s.w && w2 < s.w + s.n).sort((a, b) => a.goal[w2 - a.w] - b.goal[w2 - b.w])
    const list = cell(c.row, c.w), i = list.findIndex((s) => s.id === c.seg)
    if (c.first) { cursor({ row: c.row, w: c.w, seg: list.at(-1)?.id ?? null }); return }
    if (go) { const s = c.seg && D.seg(c.seg); if (!s) return; if (ev.key === " ") { onPick(s.pr); return } if (lift(s, e.x(c.w + 0.5), e.yc(c.row, at(c.w)), c.w, ev.shiftKey)) { hold.current.keys = true; place(e.x(hold.current.w + hold.current.n) + 10, e.yc(c.row, at(c.w)) + 10) } return }
    if (dir[1]) { const w2 = Math.max(0, Math.min(39, c.w + dir[1])), l = cell(c.row, w2); cursor({ row: c.row, w: w2, seg: (l.find((s) => s.id === c.seg) ?? l[Math.min(Math.max(i, 0), l.length - 1)])?.id ?? null }); return }
    if (list[i + dir[0]]) { cursor({ ...c, seg: list[i + dir[0]].id }); return }
    const r = e.body.order[e.rank.get(c.row) + dir[0]]; if (r == null) return
    const l = cell(r, c.w); cursor({ row: r, w: c.w, seg: (dir[0] > 0 ? l[0] : l.at(-1))?.id ?? null })
  }
  useEffect(() => { const f = (ev) => { if (ev.key === "Escape" && hold.current) { ev.preventDefault(); ev.stopPropagation(); drop(false) } }; window.addEventListener("keydown", f, true); return () => window.removeEventListener("keydown", f, true) }, []) // eslint-disable-line
  const lone = (i) => { if (!hold.current && !busy) eng.current.set({ row: i ?? (solo ? rowOf(solo) : null) }) }

  return (
    <div ref={box} className="pl-weave" tabIndex={0} role="application" aria-roledescription="dokuma tezgâhı" aria-label="Kim, ne zaman, ne üzerinde" data-held={hint && !hint.key ? "" : undefined} data-hint={hint ? "" : undefined} data-preview={preview ? "" : undefined}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={leave} onKeyDown={keys} onBlur={() => { if (!hold.current) { eng.current.set({ cursor: null }); tell(null) } }}>
      <canvas ref={cv} aria-hidden="true" />
      {TEAM.map((t) => <Name key={t.id} id={t.id} hot={bulges.some((b) => b.p === t.id)} end={ends.get(t.id)} onOpen={loupe.open} set={(el) => (el ? els.current.set(t.i, el) : els.current.delete(t.i))} onOver={lone} />)}
      <span ref={(el) => (el ? els.current.set(OPEN, el) : els.current.delete(OPEN))} className="pl-name" data-open data-tip="Henüz kimseye verilmeyen iş">Sahipsiz</span>
      {rows.groups.map((g) => <span key={g.id} ref={(el) => (el ? heads.current.set(g.id, { el, g }) : heads.current.delete(g.id))} className="pl-group" style={g.color ? { "--yarn": g.color } : undefined}>{g.label}</span>)}
      {bulges.map((b) => <button key={b.id} ref={(el) => (el ? tags.current.set(b.id, { el, b }) : tags.current.delete(b.id))} type="button" className="pl-tag" data-mild={b.peak < 1.2 || undefined} data-off={(pr && !b.segs.some((x) => x.pr === pr)) || undefined} tabIndex={-1} data-tip={`${MEMBER.get(b.p).first}: yalnız bunu dengele`} onClick={() => onPreview(b.p)}>{pc(b.peak)}</button>)}
      <button ref={orb} type="button" className="pl-orb" aria-label="Bugüne dön" data-tip={far ? "Bugüne dön" : `Bugün, ${when(Math.round(NOW * 7))}`} onClick={() => { const e = eng.current; e.pan(NOW - e.cam.gs * (phone ? 0.2 : 0.26)) }}><Orb size={phone ? 26 : 31} shadow mood={busy ? "happy" : "idle"} /></button>
      {loupe.at && <Loupe {...loupe} D={D} h={h} box={eng.current.box} />}
      <div ref={note} className="pl-note" data-on={hint ? "" : undefined} aria-live="polite">{hint && <Hint h={hint} />}</div>
    </div>
  )
})

/** Sürüklerken: kim ne kadar dolacak */
function Hint({ h }) {
  if (h.key) return <><b>{h.title}</b><span>{[h.text, h.when].filter(Boolean).join(" · ")}{h.grab && <kbd className="ty-kbd">↵</kbd>}</span></>
  const tone = h.v > 1.02 ? "bad" : h.still ? undefined : "good", blank = !h.open && !h.level
  return (
    <>
      <b>{h.open ? "Sahipsiz" : MEMBER.get(h.to).first}{!h.open && <em data-tone={tone}>{!h.still && h.to !== h.seg.p ? `${pc(h.was)} → ${pc(h.v)}` : pc(h.v)}</em>}</b>
      <span data-tone={blank ? "warn" : undefined}>{blank ? `${h.skill} bilmiyor` : h.dw ? `${Math.abs(h.dw)} hafta ${h.dw > 0 ? "ileri" : "geri"}, ${when(h.w * 7)}` : `${h.n} hafta, %${h.seg.pct}`}</span>
      {h.src && h.src.was > 1.02 && <span data-tone={h.src.v > 1.02 ? "warn" : "good"}>{MEMBER.get(h.src.p).first} {pc(h.src.was)} → {pc(h.src.v)}</span>}
    </>
  )
}
