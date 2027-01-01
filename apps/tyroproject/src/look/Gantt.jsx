// Zaman çizelgesi: her satır bir proje, çubuk başlangıçtan söze. Dolu kısım biten iş; kırmızı kesik uç, olası bitişin sözü aşan kısmı.
import { useMemo, useRef, useState } from "react"
import { clamp, hideTip, month, pct, usePhone } from "@tyro/ui"
import { MONTHS, TODAY_D, actions, openProject, when, yarn } from "@/state/index.js"
import { Proj, healthOf } from "./parts.jsx"
import { Cloth } from "./Cloth.jsx"

const GROUP = (p) => p.areaName
/**
 * rows: projeler · from, to: gün aralığı · group: konu başlıklarıyla · boy: satır boyu · kilim: biten kısım dokuma olsun · drag: çubuğu çekince proje hafta hafta kayar
 * stones: taşlar görünsün · side: ad sütununun eni
 */
export function Gantt({ rows, from, to, group, boy = "2.625rem", side = "13.5rem", kilim, drag, stones = true, light }) {
  const phone = usePhone(), box = useRef(null), act = useRef(null), [pull, setPull] = useState(null), x = (d) => ((clamp(d, from, to) - from) / (to - from)) * 100
  const months = useMemo(() => MONTHS.filter((m) => m.w * 7 >= from - 1 && m.w * 7 < to - 6), [from, to]), list = useMemo(() => { if (!group) return [[null, rows]]; const m = new Map(); for (const p of rows) m.set(GROUP(p), [...(m.get(GROUP(p)) ?? []), p]); return [...m] }, [rows, group])
  const wide = phone ? "6.5rem" : side, gap = phone ? 2 : 1
  const down = (p) => (e) => { if (!drag || p.state === "bitti" || e.button) return; hideTip(); act.current = { id: p.id, x: e.clientX, w: box.current.querySelector(".pj-g-yol").clientWidth }; e.currentTarget.setPointerCapture(e.pointerId) }
  const move = (e) => { const a = act.current; if (!a) return; const by = Math.round((((e.clientX - a.x) / a.w) * (to - from)) / 7); if (Math.abs(e.clientX - a.x) > 4) { a.on = true; setPull({ id: a.id, by }) } }
  const up = () => { const a = act.current, q = pull; act.current = null; setPull(null); if (a?.on) { if (q?.by) actions.shiftProject(a.id, q.by) } else if (a) openProject(a.id) }
  return (
    <div className="pj-gantt" style={{ "--ad": wide, "--boy": boy, ...(kilim ? { "--kalin": `${kilim}px` } : {}) }} data-light={light}>
      <div className="pj-g-ic" ref={box}>
        <div className="pj-g-bas"><div /><div>{months.map((m, i) => i % gap === 0 && !(x(m.w * 7) > x(TODAY_D) - 6.5 && x(m.w * 7) < x(TODAY_D) + 3.5) && <span key={+m.date} data-yil={m.date.getMonth() === 0 || undefined} style={{ left: `${x(m.w * 7)}%` }}>{m.date.getMonth() === 0 ? m.date.getFullYear() : month(m.date)}</span>)}<em style={{ left: `${x(TODAY_D)}%` }}>Bugün</em></div></div>
        <div className="pj-g-tel">{months.map((m) => <i key={+m.date} style={{ left: `${x(m.w * 7)}%` }} />)}<b style={{ left: `${x(TODAY_D)}%` }} /></div>
        {list.map(([g, ps]) => <div key={g ?? "hep"}>{g && <div className="pj-g-grup">{g}<small>{ps.length} proje</small></div>}{ps.map((p) => {
          const by = pull?.id === p.id ? pull.by * 7 : 0, a = x(p.start + by), b = x(p.end + by), done = p.state === "bitti", slip = done ? 0 : p.finish.p80 - p.end, tail = slip > 2 && !by, [t] = healthOf(p), edge = x(tail ? p.finish.p80 : p.end + by), cut = p.start < from ? Math.max(0, (p.progress - (from - p.start) / (p.end - p.start)) / (1 - (from - p.start) / (p.end - p.start))) : p.progress
          return (
            <div key={p.id} className="pj-g-satir" data-light={`proje-${p.id}`}>
              {phone ? <button type="button" className="pj-ad" onClick={() => openProject(p.id)}><span>{p.name}</span></button> : <Proj p={p} s={26} sub={done ? `${when(p.end)} bitti` : p.state === "sirada" ? `${when(p.start)} başlıyor` : `${pct(p.progress)} bitti`} />}
              <div className="pj-g-yol">
                <button type="button" className="pj-bar" data-tut={(drag && !done) || undefined} data-cekiliyor={by ? "" : undefined} style={{ "--yarn": yarn(p.id), left: `${a}%`, width: `${Math.max(0.6, b - a)}%` }} aria-label={`${p.name}: ${when(p.start)} – ${when(p.end)}`}
                  data-tip={by ? undefined : `${p.name}: ${when(p.start)} – ${when(p.end)}${done ? ", bitti" : `; biten ${pct(p.progress)}, olası bitiş ${when(p.finish.p80)}`}`}
                  onPointerDown={down(p)} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { act.current = null; setPull(null) }} onClick={(e) => (!drag || done || e.detail === 0) && openProject(p.id)} onKeyDown={(e) => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (drag && !done && s && e.shiftKey) { e.preventDefault(); actions.shiftProject(p.id, s) } }}>
                  {kilim ? <span className="pj-bar-kilim"><Cloth id={p.id} v={cut} h={kilim} cell={1.1} /></span> : <i data-tam={done || undefined} style={{ width: `${cut * 100}%` }} />}
                </button>
                {stones && p.stones.filter((s) => s.d + by > from && s.d + by < to).map((s) => <i key={s.id} className="pj-tas" data-t={s.d < TODAY_D ? "off" : undefined} style={{ left: `${x(s.d + by)}%` }} data-tip={`${s.name}, ${when(s.d + by)}`} />)}
                {tail && <span className="pj-kuyruk" style={{ left: `${b}%`, width: `${edge - b}%` }} />}
                {(p.end + by < to || by !== 0) && <span className="pj-g-gun" data-t={(by || tail) && t !== "iyi" ? t : undefined} data-sol={(edge > 88 && a > 12) || undefined} data-ust={(edge > 88 && a <= 12) || undefined} style={edge > 88 && a <= 12 ? undefined : { left: `${edge > 88 ? a : edge}%` }}>{by ? `${by / 7 > 0 ? "+" : "−"}${Math.abs(by / 7)} hafta, yeni bitiş ${when(p.end + by)}` : tail ? `+${slip} gün` : when(p.end)}</span>}
              </div>
            </div>)
        })}</div>)}
      </div>
    </div>
  )
}
