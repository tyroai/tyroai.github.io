import { useEffect, useMemo, useRef, useState } from "react"
import { clamp, Face, hideTip, isCalm, lightTarget, money, num, Orb, showTip, sum, tipBox, usePhone, useSize, useSpring, useTheme, Why } from "@tyro/ui"
import { ME, PEOPLE } from "@tyro/world"
import { needsEye, PAYOUT_STATES } from "@/state/index.js"
import { build, frontOf, paint } from "./flow.js"
import { rgb } from "./water.js"

const alpha = (c, a) => `rgba(${rgb(c).map((x) => Math.round(x * 255)).join()},${a})`, face = (name) => PEOPLE.find((p) => p.name === name) ?? { name }
const LABEL = { hazir: "Hazırlık", bayi: "Geliştirme", onay: "Onay", odeme: "Ödeme" }
const ready = (p) => p.status === "onay" && !p.odd // tek basışla geçer; itiraz, inceleme ve sıra dışı iade tarakta kalır

/**
 * Hakediş akışı. rows: ayın hakedişleri · focus: açık bayinin hakediş kimliği · why: toplamın dökümü · onPick(id) · onApprove(kimlikler)
 * Kapıyı aşağı çekince üstünde kalan bayilerin ışığı geçer; karar isteyenler (düğüm, kelepçe, halka) yerinde kalır.
 */
export function Flow({ rows, month, focus, why, onPick, onApprove }) {
  const [box, { w: full, h }] = useSize(), cv = useRef(null), phone = usePhone(), [theme] = useTheme(), calm = isCalm(), pad = useSpring(focus && !phone && full > 1000 ? 418 : 0), w = Math.round(full - pad) // mercek açılınca akış yanına sığar; beş kapıya yer kalmayacaksa yerinde durur, mercek üstünde açılır
  const [over, setOver] = useState(null), [pull, setPull] = useState(null), st = useRef({ front: new Map(), reveal: calm ? 1 : 0, raf: 0, last: 0 }).current
  const f = useMemo(() => {
    const L = phone ? h : w, V = phone ? w : h, start = phone ? 128 : 0, orb = { u: phone ? 292 : Math.round(clamp(L * 0.285, 190, 420)), v: phone ? V / 2 + 12 : V * 0.56 }
    return { L, V, start, orb, waist: phone ? 38 : 42, src: phone ? [26, V - 26] : [194, V - 104], lane: phone ? [46, V - 14] : [84, V - 92], fan: orb.u + (phone ? 96 : Math.max(150, L * 0.17)), end: phone ? L - 82 : L - Math.max(116, L * 0.1), sink: phone ? V - 4 : V - 78 }
  }, [w, h, phone])
  const flow = useMemo(() => (w ? build(rows, f) : null), [rows, f, w])
  const wait = useMemo(() => rows.filter(ready), [rows]), gate = flow?.gates[2]
  const opened = useMemo(() => (pull == null || !flow ? [] : flow.lanes.filter((l) => ready(l.p) && l.mid <= pull)), [pull, flow])
  const preview = useMemo(() => new Set(opened.map((l) => l.p.id)), [opened]), shown = over ?? focus
  const color = useMemo(() => { if (!cv.current) return null; const css = getComputedStyle(cv.current), v = (n) => css.getPropertyValue(n).trim(); return { a: alpha, ink: v("--ty-ink"), ink3: v("--ty-ink-3"), hi: v("--ty-light-hi"), light: v("--ty-light"), warn: v("--ty-warn"), bad: v("--ty-bad"), paper: v("--ty-paper"), line: alpha(v("--ty-ink"), theme === "dark" ? 0.1 : 0.075), lineHi: alpha(v("--ty-ink"), theme === "dark" ? 0.045 : 0.025) } }, [theme, w > 0]) // eslint-disable-line
  const now = useRef({}); now.current = { w: full, h, phone, f, flow, focus: shown, preview, color, dark: theme === "dark" }
  const draw = (t) => {
    const s = now.current, dt = Math.min(240, t - (st.last || t)); st.last = t; st.raf = 0
    if (!s.w || !s.flow || !s.color) return
    let busy = false
    if (st.reveal < 1) { st.t = (st.t ?? 0) + dt / 1300; st.reveal = Math.min(1, 1 - (1 - Math.min(1, st.t)) ** 3); if (st.t >= 1) st.reveal = 1; busy = true }
    for (const l of s.flow.lanes) { // ışık kapıdan kapıya akar
      const goal = s.preview.has(l.p.id) ? 3 : l.p.step, was = st.front.get(l.p.id) ?? goal, d = goal - was
      if (Math.abs(d) > 0.01 && !calm) { st.front.set(l.p.id, was + d * Math.min(1, dt / 150)); busy = true } else st.front.set(l.p.id, goal)
    }
    paint(cv.current, { ...s, front: st.front, reveal: st.reveal, dpr: Math.min(2, devicePixelRatio || 1) })
    if (busy) wake()
  }
  const wake = () => { if (!st.raf) st.raf = requestAnimationFrame(draw) }
  useEffect(() => { wake() }); useEffect(() => () => { cancelAnimationFrame(st.raf); st.raf = 0; hideTip() }, []) // eslint-disable-line
  useEffect(() => { if (!calm && st.month && st.month !== month) { st.front.clear(); st.reveal = 0; st.t = 0.25; wake() } st.month = month }, [month]) // eslint-disable-line

  // Turun ve TYRO'nun gösterebileceği yer: karar isteyenlerin işaretleri ve adları
  useEffect(() => lightTarget("hakedis-karar", () => {
    const r = box.current?.getBoundingClientRect(), ls = flow?.lanes.filter((l) => needsEye(l.p)) ?? []; if (!r || !ls.length) return null
    const us = ls.map((l) => frontOf(l.p.step, flow, f)), vs = ls.map((l) => l.mid), u = Math.min(...us) - 34, v = Math.min(...vs) - 16, long = (phone ? Math.max(...us) + 18 : f.end + 84) - u, wide = Math.max(...vs) + 16 - v
    return phone ? { left: r.left + v, top: r.top + u, width: wide, height: long } : { left: r.left + u, top: r.top + v, width: long, height: wide }
  }), [flow, f, phone]) // eslint-disable-line

  const local = (e) => { const r = box.current.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return phone ? [y, x] : [x, y] }
  const hit = (e) => { const [u, v] = local(e); if (!flow || u < f.fan - 60) return null; let best = null, d = 14; for (const l of flow.lanes) { const k = v < l.v0 ? l.v0 - v : v > l.v1 ? v - l.v1 : 0; if (k < d) { d = k; best = l } } return best }
  const tell = (l) => { const r = box.current.getBoundingClientRect(), p = l.p, u = frontOf(st.front.get(p.id) ?? -1, flow, f); showTip(phone ? r.left + l.mid : r.left + u, phone ? r.top + u - 6 : r.top + l.v0 - 2, tipBox(p.name, [["Net", money(p.net), "var(--ty-light)"], ["Kesinti", `−${money(p.cut)}`], ...(p.times >= 2.5 ? [["İade", `olağanın ${num(Math.round(p.times))} katı`, "var(--ty-bad)"]] : []), [PAYOUT_STATES[p.status].label, p.dispute?.state === "acik" ? p.dispute.reason : p.tier]])) }
  const seek = (e) => { const l = hit(e); if (l?.p.id !== over) { setOver(l?.p.id ?? null); l ? tell(l) : hideTip() } }
  const key = (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], ls = flow?.lanes ?? []; if (d && ls.length) { e.preventDefault(); const i = ls.findIndex((l) => l.p.id === (over ?? focus)), l = ls[(i + d + ls.length) % ls.length]; setOver(l.p.id); tell(l) } else if (e.key === "Enter" && over) { e.preventDefault(); hideTip(); onPick(over) } }
  // Kapı: tutamağı aşağı çek, bırakınca onay
  const grip = useRef(false), at = (e) => clamp(local(e)[1], f.lane[0] - 8, f.lane[1] + 6), done = (ids) => { setPull(null); if (ids.length) onApprove(ids) }
  const spot = (u, v) => (phone ? { left: v, top: u } : { left: u, top: v }), knob = pull ?? f.lane[0] - 8
  // Adı yazılanlar: karar isteyen bayiler (itiraz, inceleme, sıra dışı iade) ve kademeler; gerisi üstüne gelince. Yer darsa kademe adı yukarı kayar, bayinin adı silinmez
  const names = useMemo(() => {
    if (!flow || phone) return []
    const out = [], free = (v) => out.every((x) => Math.abs(x.v - v) > 14); let tier = null
    for (const l of flow.lanes) { const tone = !needsEye(l.p) ? null : l.p.status === "itiraz" ? "warn" : "bad"; if (tone && free(l.mid)) out.push({ id: l.p.id, text: l.p.name, v: l.mid, tone }) }
    for (const l of flow.lanes) if (l.p.tier !== tier) { tier = l.p.tier; const v = [7, 4, 1, -2, -5, -8].map((d) => l.v0 + d).find(free); if (v != null) out.push({ id: tier, text: tier, v, tier: true, tip: money(sum(rows.filter((r) => r.tier === tier), (r) => r.net)) }) }
    return out
  }, [flow, rows, phone]), lit = flow?.lanes.find((l) => l.p.id === shown)
  return (
    <div ref={box} className="gg-flow" data-phone={phone || undefined} data-tight={(flow && flow.step < 78) || undefined} tabIndex={0} role="application" aria-label="Hakediş akışı: ok tuşlarıyla bayiden bayiye geç, Enter ile aç" onPointerMove={(e) => !grip.current && e.pointerType !== "touch" && seek(e)} onPointerLeave={() => { setOver(null); hideTip() }} onClick={(e) => { const l = hit(e); if (l) { hideTip(); setOver(null); onPick(l.p.id) } }} onKeyDown={key} style={{ cursor: over ? "pointer" : undefined }}>
      <canvas ref={cv} aria-hidden="true" />
      {flow && <>
        {flow.kinds.map((k) => <span key={k.id} className="gg-src" style={phone ? { left: (k.v0 + k.v1) / 2, top: f.start - 15 } : { left: 30, top: k.v0 - 17 }} data-tip={money(k.sum)}>{k.label}</span>)}
        {flow.gates.map((x) => { const p = face(x.who), mine = x.i === 2, n = rows.filter((r) => r.step === x.i).length; return (
          <div key={x.id} className="gg-gate" data-mine={mine || undefined} data-n={n || undefined} style={phone ? { top: x.u, left: 0, right: 0 } : { left: x.u, top: 0, height: f.lane[1] + 14 }}>
            <span className="gg-gate-who" data-tip={`${x.who}, ${num(n)} hakediş`}><Face name={p.name} photo={p.photo ?? (p.name === ME.name ? ME.photo : undefined)} size={phone ? 20 : 26} tip={false} />{!phone && <span><em>{LABEL[x.id]}</em>{n > 0 && <b>{n}</b>}</span>}</span>
            <i style={phone ? undefined : { top: mine ? knob : f.lane[0] - 10 }} />
          </div>) })}
        {names.map((x) => <span key={x.id} className="gg-to" data-tier={x.tier || undefined} data-tone={x.tone} data-tip={x.tip} style={{ left: f.end + 10, top: x.v, opacity: lit && Math.abs(x.v - lit.mid) < 15 ? 0 : 1 }}>{x.text}</span>)}
        {lit && !phone && <span className="gg-to" data-on style={{ left: f.end + 10, top: lit.mid }}>{lit.p.name}</span>}
        {!phone && <span className="gg-src" style={{ left: (f.orb.u + f.fan) / 2, top: f.sink + 2, transform: "translateX(-50%)" }} data-tip="Marka katkısı ve iade">Kesinti</span>}
        <Why {...why} label="Ayın dökümü"><span className="gg-heart" style={spot(f.orb.u, f.orb.v)}><Orb size={phone ? 46 : 56} shadow /></span></Why>
        {gate && onApprove && wait.length > 0 && (
          <button type="button" className="gg-knob" role="slider" aria-orientation={phone ? "horizontal" : "vertical"} aria-label="Onay kapısı: çek, bırakınca üstündekiler onaylanır" aria-valuemin={0} aria-valuemax={wait.length} aria-valuenow={opened.length} aria-valuetext={`${opened.length} bayi`} data-drag={pull != null || undefined} style={spot(gate.u, knob)} data-tip={pull == null ? "Çek: geçtiğin bayiler onaylanır" : undefined}
            onClick={(e) => e.stopPropagation()} onPointerDown={(e) => { hideTip(); setOver(null); grip.current = true; e.currentTarget.setPointerCapture(e.pointerId); setPull(at(e)) }} onPointerMove={(e) => { if (grip.current) { e.stopPropagation(); setPull(at(e)) } }}
            onPointerUp={(e) => { e.stopPropagation(); if (!grip.current) return; grip.current = false; done([...preview]) }} onPointerCancel={() => { grip.current = false; setPull(null) }}
            onBlur={() => !grip.current && setPull(null)} onKeyDown={(e) => { const ls = flow.lanes.filter((l) => ready(l.p)), d = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 1, ArrowLeft: -1, End: 99, Home: -99 }[e.key]; if (d || e.key === "Enter" || (e.key === "Escape" && pull != null)) e.stopPropagation(); if (d) { e.preventDefault(); const i = clamp(opened.length + d, 0, ls.length); setPull(i ? ls[i - 1].mid + 0.5 : null) } else if (e.key === "Enter") { e.preventDefault(); done([...preview]) } else if (e.key === "Escape" && pull != null) { e.preventDefault(); setPull(null) } }}>
            <span className="gg-knob-grip" />{pull != null && <span className="gg-knob-say">{opened.length ? <>{num(opened.length)} bayi <b>{money(sum(opened, (l) => l.p.net))}</b></> : "Çek"}</span>}
          </button>)}
      </>}
    </div>
  )
}
