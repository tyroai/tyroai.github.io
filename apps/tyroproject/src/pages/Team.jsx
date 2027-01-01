// Ekip: raf raf makara. İplik iş, açıkta kalan mil boş yer. Ara, haftaları seç, ışık boşluğu doldursun; ipliği çekip başkasına ver.
import { createRef, useCallback, useEffect, useMemo, useRef, useState } from "react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { Button, Dock, Empty, Find, Hero, Icon, Num, Orb, Select, Stage, clamp, fold, hideTip, isCalm, month, showTip, tipBox, usePhone, useSize, useTheme } from "@tyro/ui"
import { MEMBER, MONTHS, NEAR, NOW, PROJECT, SKILLS, TEAM, actions, derive, moveSeg, now, openPerson, parse, plan, scene, skillName, usePlan, when, yarn } from "../state/index.js"
import { HEAD, Spool } from "../motif/Spool.jsx"
import { racks } from "../motif/racks.js"
import "./Team.css"

const LENS = 436
/** Hafta cetvelinin x'i: büyük rakamın (kitteki .ty-big) sağından, ay adına yer bırakarak */
const railAt = () => Math.round(74 + 1.98 * clamp(window.innerWidth * 0.054, 46.4, 76))
const range = (a, b) => (a === b ? when(a * 7) : `${when(a * 7)} – ${when(b * 7 + 4)}`)
const MON = MONTHS.filter((m) => m.w > -0.4 && m.w < NEAR - 0.6)

export default function Team({ pick }) {
  const D = usePlan(), phone = usePhone(), [theme] = useTheme(), [ref, { w: W, h: H }] = useSize(), heard = scene.use((s) => s.find)
  const [q, setQ] = useState(""), [skill, setSkill] = useState(null), [span, setSpan] = useState(null), [pull, setPull] = useState(null), first = useRef(true), brush = useRef(null)
  const ask = useCallback((text) => { const r = parse(text); setQ(text); setSkill(r.skill); setSpan(r.period && !r.period.out ? r.period : null) }, [])
  // Sor ya da başka sayfa aramayı buradan açar
  useEffect(() => { if (heard) { ask(heard); scene.set((s) => ({ ...s, find: "" })) } }, [heard, ask])
  useEffect(() => { const id = setTimeout(() => { first.current = false }, 1700); return () => clearTimeout(id) }, [])
  const clear = () => { setQ(""); setSkill(null); setSpan(null) }

  const want = pull ? { skill: pull.skill, a: pull.a, b: pull.b, except: [pull.from], min: 1 } : skill || span ? { skill, a: span?.a ?? 0, b: span?.b ?? NEAR - 1, min: span ? 15 : 1, except: [] } : null
  const named = !want && q.trim().length > 1 ? TEAM.filter((m) => fold(`${m.name} ${m.role} ${m.dept}`).includes(fold(q.trim()))) : null
  const free = useMemo(() => (want ? D.whoIsFree(want) : null), [D, want?.skill, want?.a, want?.b, want?.min, pull]) // eslint-disable-line
  const hits = free ? new Map(free.map((f) => [f.p, f])) : named && new Map(named.map((m) => [m.id, null]))
  const rank = useMemo(() => (pull || !hits ? TEAM.map((m) => m.id) : [...hits.keys(), ...TEAM.filter((m) => !hits.has(m.id)).map((m) => m.id)]), [free, named?.map((m) => m.id).join(), pull]) // eslint-disable-line
  const keep = useRef(null); if (!pull) keep.current = { rank, grouped: !hits } // çekerken diziliş donar, hedef elin altından kaymaz
  const rail = phone ? 18 : railAt(), low = !phone && window.innerHeight <= 560 // kitin alçak pencere sınırı
  const L = useMemo(() => (W ? racks(keep.current.rank, { W, H, phone, low, grouped: keep.current.grouped, left: phone ? 40 : rail + 26, right: phone ? 8 : 26, lens: pick && !phone ? LENS : 0 }) : null), [keep.current.rank, keep.current.grouped, W, H, phone, low, !!pick, rail]) // eslint-disable-line
  const spools = useRef(new Map(TEAM.map((m) => [m.id, createRef()]))), thread = useRef(null), grab = useRef(null)
  // Oklar: yanda komşu, aşağı yukarı öteki rafta en yakını
  const onStep = (id, dx, dy) => {
    const ids = keep.current.rank, me = L.at.get(id), c = (q) => q.x + q.col / 2, far = (k) => { const q = L.at.get(k); return Math.abs(q.y - me.y) * 9 + Math.abs(c(q) - c(me)) }
    const to = dx ? ids[(ids.indexOf(id) + dx + ids.length) % ids.length] : ids.filter((k) => (L.at.get(k).y - me.y) * dy > 1).sort((a, b) => far(a) - far(b))[0]
    if (to) ref.current.querySelector(`[data-id="${to}"]`)?.focus()
  }

  // İpliği çek: başka makaranın üstünde, o makara işi şimdiden sarar
  const onPull = (kind, e, from, hit) => {
    const box = ref.current.getBoundingClientRect(), g = grab.current
    if (kind === "start") {
      const seg = now().seg(hit.lay.seg), a = Math.max(0, seg.w), b = Math.min(NEAR - 1, seg.w + seg.n - 1)
      grab.current = { seg, from, x: e.clientX - box.left, y: e.clientY - box.top, to: null }
      setPull({ from, skill: seg.skill, a, b, pr: seg.pr })
      return
    }
    if (!g) return
    const redraw = (id, P) => id && spools.current.get(id).current?.paint(P)
    if (kind === "move") {
      const x = e.clientX - box.left, y = e.clientY - box.top, dx = x - g.x
      thread.current?.setAttribute("d", `M${g.x} ${g.y}C${g.x + dx * 0.3} ${g.y + 46} ${x - dx * 0.2} ${y + 46} ${x} ${y}`)
      thread.current?.nextSibling?.setAttribute("cx", x); thread.current?.nextSibling?.setAttribute("cy", y)
      const to = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.dataset?.id && MEMBER.has(n.dataset.id))?.dataset.id ?? null, ok = to !== g.from ? to : null
      if (ok !== g.to) { const old = g.to, at = (id, v) => id && spools.current.get(id).current.over(v); at(old, false); at(ok, true); g.to = ok; g.D = ok ? derive(moveSeg(plan.get(), g.seg.id, { to: ok })) : null; redraw(old, now()); redraw(g.from, g.D ?? now()); if (ok) redraw(ok, g.D) }
      if (ok) { const m = MEMBER.get(ok), v = Math.max(...Array.from({ length: g.seg.w + g.seg.n - Math.max(0, g.seg.w) }, (_, i) => g.D.cell(ok, Math.max(0, g.seg.w) + i).v)), r = spools.current.get(ok).current.rect(); showTip(r.left + r.width / 2, r.top + 10, tipBox(m.first, [[PROJECT.get(g.seg.pr).name, `%${g.seg.pct}`, yarn(g.seg.pr)], [skillName(g.seg.skill), m.skills[g.seg.skill] ? `${m.skills[g.seg.skill]}/3` : "Yok"], ["En dolu hafta", `%${Math.round(v * 100)}`, v > 1.02 ? "var(--ty-bad)" : undefined]])) } else hideTip()
      return
    }
    grab.current = null; hideTip(); setPull(null); if (g.to) spools.current.get(g.to).current.over(false)
    if (kind !== "drop" || !g.to || !actions.move(g.seg.id, { to: g.to })) { redraw(g.from, now()); redraw(g.to, now()) }
  }
  useEffect(() => { if (!pull) return undefined; const f = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); onPull("cancel", e) } }; window.addEventListener("keydown", f, true); return () => window.removeEventListener("keydown", f, true) }, [pull]) // eslint-disable-line

  // Hafta seçimi: eksende aşağı yukarı sürükle
  const weekOf = (e) => Math.max(0, Math.min(NEAR - 1, Math.floor((e.clientY - e.currentTarget.getBoundingClientRect().top) / L.h)))
  const sweep = { onPointerDown: (e) => { const w = weekOf(e); brush.current = w; e.currentTarget.setPointerCapture(e.pointerId); setSpan({ a: w, b: w, label: range(w, w) }) }, onPointerMove: (e) => { if (brush.current == null) return; const w = weekOf(e), a = Math.min(w, brush.current), b = Math.max(w, brush.current); setSpan((s) => (s?.a === a && s?.b === b ? s : { a, b, label: range(a, b) })) }, onPointerUp: () => { brush.current = null }, onPointerCancel: () => { brush.current = null } }
  const later = free?.length === 0 && !pull ? (() => { for (let by = 1; by < 20; by++) { const a = want.a + by, b = Math.min(NEAR - 1, want.b + by); if (a > NEAR - 1) return null; const n = D.whoIsFree({ ...want, a, b: Math.max(a, b) }); if (n.length) return { a, b: Math.max(a, b), n: n.length } } return null })() : null
  const seen = want && want.a < NEAR, glow = seen ? [want.a, Math.min(NEAR - 1, want.b)] : null, // 12 haftadan sonrası sorulabilir ama makarada görünmez
     t = D.totals(), searching = !!hits && !pull
  return (
    <Stage ref={ref} className="pp-team" data-phone={phone || undefined} data-tight={L?.tight || undefined} data-pull={pull ? "" : undefined} style={{ "--rail": `${rail}px`, height: (phone || low) && L ? L.height : undefined }}>
      {L && L.shelves.map((s, i) => (
        <div key={i} className="pp-shelf" style={{ top: s.y, height: HEAD + L.h * NEAR, "--now": `${HEAD + NOW * L.h}px` }}>
          {(span || pull) && seen && <i className="pp-band" style={{ top: HEAD + want.a * L.h, height: (glow[1] - glow[0] + 1) * L.h }} />}
          <div className="pp-weeks" data-light={i ? undefined : "haftalar"} style={{ top: HEAD, height: L.h * NEAR }} {...sweep} data-tip={i ? undefined : "Haftaları seç"}>
            {MON.map((m) => <span key={+m.date} data-near={Math.abs(m.w - NOW) * L.h < 15 || undefined} style={{ top: m.w * L.h }}>{month(m.date)}</span>)}
          </div>
          <span className="pp-orb" style={{ top: HEAD + NOW * L.h, left: rail }} data-tip={`Bugün ${when(NOW * 7)}`}><Orb size={phone ? 18 : 26} shadow look={{ x: 0.8, y: 0.5 }} /></span>
          <i className="pp-plank" style={{ top: HEAD + L.h * NEAR + 2 }} />
        </div>
      ))}
      {L && TEAM.map((m, i) => { const hit = hits?.get(m.id), is = !hits || hits.has(m.id) || pull?.from === m.id; return <Spool key={m.id} m={m} D={D} box={L.at.get(m.id)} h={L.h} theme={theme} dim={!is} glow={hits?.has(m.id) && hit ? glow : null} room={searching && hit ? (hit.room / m.base) * 100 : null} on={pick === m.id} enter={first.current && !isCalm() ? 40 + i * 12 : null} onOpen={openPerson} onPull={onPull} onStep={onStep} handle={spools.current.get(m.id)} /> })}
      {pull && <svg className="pp-pull" aria-hidden="true"><path ref={thread} fill="none" style={{ stroke: yarn(pull.pr) }} /><circle r="6" style={{ fill: yarn(pull.pr) }} cx="-20" cy="-20" /></svg>}
      <Hero sub={searching ? (want ? "kişide yer var" : "kişi") : "dolu, 12 hafta"}>{searching ? <Num className="ty-big" v={hits.size} /> : <span data-light="doluluk"><Num className="ty-big" v={t.occupancy} kind="pct" /></span>}</Hero>
      {searching && !hits.size && <div className="pp-none"><Empty action={later ? <Button kind="light" onClick={() => setSpan({ ...later, label: range(later.a, later.b) })}>{when(later.a * 7)} haftasında {later.n} kişi</Button> : <Button onClick={clear}>Temizle</Button>}>{want ? "Bu haftalarda yer yok" : "Kimse bulunamadı"}</Empty></div>}
      <Dock label="Ekip araması">
        <Find value={q} onChange={ask} placeholder="React, martta boş" style={{ width: phone ? "12rem" : "13.5rem" }} onKeyDown={(e) => { if (e.key === "Escape" && (q || want)) { e.preventDefault(); e.stopPropagation(); clear() } if (e.key === "Enter" && hits?.size) openPerson([...hits.keys()][0]) }} />
        <Select label="Beceri" all="Beceri" size="sm" value={skill} options={Object.entries(SKILLS).map(([id, label]) => ({ id, label, hint: TEAM.filter((m) => m.skills[id]).length }))} onChange={(v) => { setSkill(v); setQ("") }} />
        {span && <button type="button" className="ty-chip" aria-pressed="true" aria-label={`${span.label ?? range(span.a, span.b)}, kaldır`} onClick={() => { setSpan(null); setQ("") }}>{span.label ?? range(span.a, span.b)}<Icon of={Cancel01Icon} size={13} /></button>}
        {(q || skill) && !span && <Button kind="ghost" size="sm" icon={Cancel01Icon} tip="Temizle" onClick={clear} />}
      </Dock>
    </Stage>
  )
}
