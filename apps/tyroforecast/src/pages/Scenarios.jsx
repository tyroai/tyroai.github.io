// Senaryolar: aynı küre, birkaç ışık. Sıfır çizgisi plan; demet planın üstüne çıktıkça kazandırır, duvardaki hedefi geçen payı aydınlanır.
import "./Ufuk.css"
import "./Scenarios.css"
import { useEffect, useMemo, useRef, useState } from "react"
import LockKeyholeIcon from "@hugeicons/core-free-icons/LockKeyholeIcon"
import { Button, Delta, Dock, Empty, Hero, Num, Orb, Segmented, Stage, pct, toast, useKeys, usePhone, useRoute } from "@tyro/ui"
import { LEVERS, adoptScenario, allLocked, editScenario, fmt, numOf, readLever as read, recallPlan, refocus, removeScenario, saveScenario, scenarioWorld, store, usePlan, useScope, useView, view } from "../state/index.js"
import { Chance } from "../ufuk/Mini.jsx"
import { Scope } from "./Ufuk.Scope.jsx"
import { Desk } from "./Scenarios.Desk.jsx"
import { Fan } from "./Scenarios.Fan.jsx"
import { fanOf, seeker } from "./Scenarios.fan.js"

const MAX = 3, same = (a, b) => LEVERS.every((l) => Math.abs(a[l.id] - b[l.id]) < 1e-9), plus = (v) => (v > 0 ? "+" : "")

export default function Scenarios() {
  const w = usePlan(), s = store.use(), [sel, setSel] = useScope(), { unit: base, months } = useView(), phone = usePhone(), { query, go } = useRoute("ufuk")
  const unit = query.olcu === "kar" ? "kar" : base, f = fmt(unit), full = f, [trial, setTrial] = useState(null), [naming, setNaming] = useState(null), wait = useRef(0), pulling = useRef(null)
  const put = (patch) => go("senaryolar", { ...query, ...patch }, { replace: true })
  // Sahnedekiler adreste durur; sonuncusu öndedir. "-" hepsi sönük
  const all = useMemo(() => s.scenarios.map((x) => (trial?.id === x.id ? { ...x, levers: { ...x.levers, ...trial.levers } } : x)), [s.scenarios, trial])
  const first = useMemo(() => [...s.scenarios].map((x) => [x.id, scenarioWorld(x, s).total({}, "lira", 12).odds]).sort((a, b) => a[1] - b[1]).slice(-MAX).map(([id]) => id), []) // eslint-disable-line
  const on = (query.sec == null ? first : query.sec.split(",")).filter((id) => all.some((x) => x.id === id)).slice(-MAX), focus = on[on.length - 1], show = (ids) => put({ sec: ids.slice(-MAX).join(",") || "-" })
  const lift = (id) => show([...on.filter((q) => q !== id), id]), lamp = (id) => (on.includes(id) ? show(on.filter((q) => q !== id)) : lift(id))

  const key = JSON.stringify(sel), facts = useMemo(() => Object.fromEntries(all.map((x) => { const q = scenarioWorld(x, s), t = unit === "kar" ? q.sums(sel, unit, months) : q.total(sel, unit, months), diff = t.mid - w.sums(sel, unit, months).mid; return [x.id, { w: q, mid: t.mid, diff, odds: t.odds ?? null, name: x.name, text: full(t.mid) }] })), [all, s, w, unit, months, key]) // eslint-disable-line
  const fan = useMemo(() => { const q = fanOf(w, on.map((id) => ({ id, w: facts[id].w })), sel, unit, months); q.beams.forEach((b) => { b.lit = b.id === focus }); return q }, [facts, on.join(), months, unit, key]) // eslint-disable-line
  const plan = w.sums(sel, unit, months), me = facts[focus], x = all.find((q) => q.id === focus)

  // ── Kollar ──
  const attempt = (id, levers) => { cancelAnimationFrame(wait.current); wait.current = requestAnimationFrame(() => setTrial(levers && { id, levers })) }
  const commit = (id, levers, text) => { cancelAnimationFrame(wait.current); setTrial(null); const had = s.scenarios.find((q) => q.id === id); if (same({ ...had.levers, ...levers }, had.levers)) return; toast(text, { undo: editScenario(id, { levers }) }); if (id !== focus) lift(id) }
  const tell = (l) => LEVERS.filter((q) => l[q.id] !== x.levers[q.id] && Math.abs(l[q.id] - s.scenarios.find((y) => y.id === focus).levers[q.id]) > 1e-9).map((q) => `${q.label} ${read(q, l[q.id])}`).join(", ") || "Kollar uydu"
  const find = () => seeker(s.scenarios.find((q) => q.id === focus), s, sel, unit, months)
  const pull = {
    start: () => { pulling.current = { id: focus, find: find(), levers: null } },
    move: (v) => { const p = pulling.current; if (p) { p.levers = p.find(v); attempt(p.id, p.levers) } },
    end: () => { const p = pulling.current; pulling.current = null; if (p?.levers) commit(p.id, p.levers, "Kollar uydu"); else setTrial(null) },
    cancel: () => { pulling.current = null; attempt(null, null) },
    nudge: (v, d) => { const was = s.scenarios.find((q) => q.id === focus).levers, seek = find(); for (let k = 1; k < 7; k++) { const l = seek(v + (d > 0 ? 1 : -1) * plan.mid * 0.003 * (k - 1)); if (!same(l, was)) { commit(focus, l, "Kollar uydu"); return } } },
  }
  const short = unit !== "kar" && me && me.mid < plan.target, toGoal = () => { const l = find()(plan.target * 1.0005); commit(focus, l, tell(l)) }

  // ── Senaryolar ──
  const create = (from) => { let n = 1; while (s.scenarios.some((q) => q.name === `Senaryo ${n}`)) n++; const { id, undo } = saveScenario(from ? `${from.name} 2` : `Senaryo ${n}`, from?.levers ?? s.base, from?.extra ?? []); setNaming(id); lift(id); toast(from ? "Kopyalandı" : "Masaya eklendi", { undo }) }
  const drop = (q) => { const undo = removeScenario(q.id); toast(`${q.name} silindi`, { undo }); if (on.includes(q.id)) show(on.filter((i) => i !== q.id)); refocus(".sn-lamp", ".sn-under .ty-btn") }
  const isIn = (q) => s.adopted === q.id && same(q.levers, s.base), adopt = (id) => { const undo = adoptScenario(id); if (undo) toast(`${facts[id].name} plana alındı`, { undo }) }
  useEffect(() => { if (naming) { const id = setTimeout(() => setNaming(null), 400); return () => clearTimeout(id) } return undefined }, [naming])
  useKeys({
    escape: () => { if (pulling.current || trial) { pull.cancel(); return undefined } if (query.mercek || on.length < 2) return false; show([focus]); return undefined },
    "mod+z": (e) => { if (e.target.closest?.("input")) return false; const l = store.undo(); if (l) toast(`${l} geri alındı`); return undefined },
    ...Object.fromEntries(all.slice(0, 9).map((q, i) => [String(i + 1), () => lamp(q.id)])),
  })

  return (
    <>
      <Scope sel={sel} onSel={setSel} phone={phone} />
      <Stage className="sn-stage" height={phone ? "max(25rem, calc(100dvh - 21.25rem))" : "max(27rem, calc(100dvh - 17.75rem))"}>
        <Fan fan={fan} names={facts} focus={focus} onFocus={lift} pull={pull} direct={!!trial} format={f} full={full} phone={phone} />
        <Hero sub={me ? <><span className="uf-name">{months} ayda</span>{Math.abs(me.diff) >= 1 && <b className="sn-diff" data-tip="Plana göre" data-down={me.diff < 0 || undefined}>{plus(me.diff)}{f(me.diff)}</b>}{me.odds != null && <span className="uf-odds" data-tip="Hedefin tutma ihtimali"><Chance v={me.odds} />{pct(me.odds)} ihtimal</span>}</> : <><span className="uf-name">{months} aylık plan</span><span data-tip="Geçen yıla göre"><Delta v={plan.yoy} /></span></>}>
          {me && <span className="sn-who">{me.name}</span>}<Num className="ty-big" v={me?.mid ?? plan.mid} {...numOf(unit, me?.mid ?? plan.mid)} still={!!trial} />
        </Hero>
        <Dock>
          <Segmented label="Ufuk" value={months} onChange={(m) => view.set({ months: m })} options={[3, 6, 12].map((id) => ({ id, label: phone ? String(id) : `${id} ay`, tip: phone ? `${id} ay` : undefined }))} /><hr />
          <Segmented label="Ölçü" value={unit} onChange={(u) => { if (u !== "kar") view.set({ unit: u }); put({ olcu: u === "kar" ? "kar" : undefined }) }} options={[{ id: "lira", label: "₺" }, { id: "ton", label: "ton" }, { id: "kar", label: "kâr" }]} />
          {allLocked(s) ? <><hr /><Button size="sm" icon={LockKeyholeIcon} tip="Bütün aylar kilitli, senaryo oynatmaz" onClick={() => toast("Kilitler açıldı", { undo: recallPlan() })}>Kilitleri aç</Button></> : short && x && <><hr /><Button kind="light" size="sm" onClick={toGoal}><Orb size={16} follow={false} />Hedefe götür</Button></>}
        </Dock>
      </Stage>
      <div className="sn-under">
        {all.length ? <Desk list={all.map((q) => ({ key: q.id, x: q, n: { ...facts[q.id], text: Math.abs(facts[q.id].diff) < 1 ? "Aynı" : `${plus(facts[q.id].diff)}${f(facts[q.id].diff)}` }, on: on.includes(q.id), lit: q.id === focus, adopted: isIn(q), naming: naming === q.id }))} onLamp={lamp} onFocus={lift} onTry={(id, p) => { if (p && id !== focus) lift(id); attempt(id, p) }} onCommit={commit} onName={(id, name) => toast("Adı değişti", { undo: editScenario(id, { name }) })} onAdopt={adopt} onCopy={create} onRemove={drop} onNew={() => create()} />
          : <Empty action={<Button kind="ink" onClick={() => create()}>Yeni senaryo</Button>}>Masada ışık yok</Empty>}
      </div>
    </>
  )
}
