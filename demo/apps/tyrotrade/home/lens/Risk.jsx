// "Neden bu rakam?": her tane bir gün, boyu günlük oran. Yanmış günler kor, yanacak olanlar boş; gemiye basınca dosyası açılır.
import { useId, useRef, useState } from "react"
import { Button, money, Num, Pop, toast } from "@tyro/ui"
import DownloadIcon from "@hugeicons/core-free-icons/Download04Icon"
import { useWatch } from "../state/model.js"
import { DAY, dayStart, fmtDay } from "../state/time.js"
import { tx } from "../state/words.js"
import { saveRisk } from "./save.js"
import "./lens.css"

const usd = (v) => money(v, "USD"), ROW = 48, EMBER = ["#f2a02a", "#ee7a24", "#e5562a", "#cf3329"]

/** Kahraman rakamın kendisi ve açılımı: <Risk onOpen={(id) => …} /> */
export function Risk({ onOpen }) {
  const w = useWatch(), { money: m, today } = w
  const W = Math.min(348, innerWidth - 56)
  const [open, set] = useState(false), ref = useRef(null), id = `k${useId().replace(/[^a-z0-9]/gi, "")}`
  const t0 = Math.min(today - DAY, ...m.ships.map((s) => s.clock.due)), t1 = Math.max(today + DAY, ...m.ships.map((s) => s.costEnd))
  const x = (t) => ((t - t0) / (t1 - t0)) * W, top = Math.max(1, ...m.ships.map((s) => s.clock.rate)), now = x(today)
  return (
    <>
      <button ref={(n) => { ref.current = n?.closest(".ty-hero") ?? n }} type="button" className="ty-why" aria-label={tx(`Riskte ${usd(m.total)}. Neden?`, `${usd(m.total)} at risk. Why?`)} aria-haspopup="dialog" aria-expanded={open} data-tip={open ? undefined : tx("Neden?", "Why?")} onClick={() => set((v) => !v)}><Num v={m.total} kind="money" cur="USD" className="ty-big" /></button>
      <Pop anchor={ref} open={open} onClose={() => set(false)} pad label={tx("Neden?", "Why?")}>
        <div className="th-risk" style={{ width: W }}>
          <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}><defs>{EMBER.map((c, i) => [<radialGradient key={`b${i}`} id={`${id}b${i}`} cx=".36" cy=".28" r=".9"><stop offset="0" stopColor="#ffe3a0" /><stop offset=".4" stopColor={c} /><stop offset="1" stopColor={c} /></radialGradient>, <linearGradient key={`s${i}`} id={`${id}s${i}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c} stopOpacity=".05" /><stop offset="1" stopColor={c} stopOpacity=".24" /></linearGradient>])}</defs></svg>
          {!m.ships.length && <p className="ty-3">{tx("Para kaybeden gemi yok.", "No ship is losing money.")}</p>}
          {m.ships.map((s) => {
            const h = 7 + (s.clock.rate / top) * 10, days = []
            // Taneler takvim günüdür: bugünün başlangıcı yanmışla yanacağı tam ayırır
            for (let t = s.clock.due, q; t < s.costEnd - 1000; t = q) { q = Math.min(s.costEnd, dayStart(t) + DAY); days.push([t, q]) }
            return (
              <button key={s.id} type="button" className="th-risk-row" style={{ height: ROW }} onClick={() => { set(false); onOpen(s.id) }} data-tip={tx(`Günde ${usd(s.clock.rate)}, ${fmtDay(s.clock.due)} → ${fmtDay(s.costEnd)}`, `${usd(s.clock.rate)} a day, ${fmtDay(s.clock.due)} to ${fmtDay(s.costEnd)}`)}>
                <span>{s.label}</span><b>{usd(s.risk.total)}</b>
                <svg width={W} height="22" aria-hidden="true">
                  <path d={`M0 11H${W}`} stroke="var(--ty-line)" /><path d={`M${now} 0V22`} stroke="var(--ty-ink-4)" strokeDasharray="1.500 2.500" />
                  {days.map(([p, q], i) => {
                    const wide = Math.max(1.500, x(q) - x(p) - 2), burnt = q <= today, k = Math.min(3, Math.floor(i / 3))
                    return <rect key={p} className="th-ember" style={{ "--d": `${i * 16}ms` }} x={x(p) + 1} y={11 - h / 2} width={wide} height={h} rx={Math.min(wide / 2, 3.500)} fill={`url(#${id}${burnt ? "b" : "s"}${k})`} stroke={EMBER[k]} strokeWidth={burnt ? 0 : 1} />
                  })}
                </svg>
              </button>
            )
          })}
          {m.ships.length > 0 && <div className="th-risk-now" style={{ left: now }}><i /></div>}
          {m.ships.length > 0 && <footer><span style={{ width: Math.max(74, Math.min(W - 84, now)) }}><b>{usd(m.soFar)}</b>{tx("bugüne dek", "so far")}</span><span><b>{usd(m.toCome)}</b>{tx("gelecek", "to come")}</span></footer>}
          <span className="th-risk-save"><Button kind="ghost" size="sm" icon={DownloadIcon} tip={tx("Excel olarak kaydet", "Save as Excel")} aria-label={tx("Excel olarak kaydet", "Save as Excel")} onClick={() => saveRisk(w).then(() => toast(tx("Excel dosyası kaydedildi", "Excel file saved")))} /></span>
        </div>
      </Pop>
    </>
  )
}
