// "Neden bu rakam?": her gemi kendi günleriyle bir iplik. Dolu kısım yanmış, içi boş kısım yanacak; gemiye basınca dosyası açılır.
import { useId, useRef, useState } from "react"
import { Button, money, Num, Pop, toast } from "@tyro/ui"
import DownloadIcon from "@hugeicons/core-free-icons/Download04Icon"
import { useWatch } from "../state/model.js"
import { DAY, fmtDay } from "../state/time.js"
import { saveRisk } from "./save.js"
import "./lens.css"

const usd = (v) => money(v, "USD"), ROW = 46

/** Kahraman rakamın kendisi ve açılımı: <Risk onOpen={(id) => …} /> */
export function Risk({ onOpen }) {
  const w = useWatch(), { money: m, today } = w
  const W = Math.min(348, innerWidth - 56)
  const [open, set] = useState(false), ref = useRef(null), id = `k${useId().replace(/[^a-z0-9]/gi, "")}`
  const t0 = Math.min(today - DAY, ...m.ships.map((s) => s.clock.due)), t1 = Math.max(today + DAY, ...m.ships.map((s) => s.doneAt))
  const x = (t) => ((t - t0) / (t1 - t0)) * W, top = Math.max(1, ...m.ships.map((s) => s.clock.rate)), now = x(today)
  return (
    <>
      <button ref={ref} type="button" className="ty-why" aria-haspopup="dialog" aria-expanded={open} data-tip={open ? undefined : "Why?"} onClick={() => set((v) => !v)}><Num v={m.total} kind="money" cur="USD" className="ty-big" /></button>
      <Pop anchor={ref} open={open} onClose={() => set(false)} pad label="Why?">
        <div className="th-risk" style={{ width: W }}>
          {!m.ships.length && <p className="ty-3">No ship is losing money.</p>}
          {m.ships.map((s) => {
            // Kalınlık günlük oran, uzunluk gün: alanı paradır
            const h = 6 + (s.clock.rate / top) * 10, a = x(s.clock.due), b = x(s.doneAt), cut = Math.min(b, Math.max(a, now))
            return (
              <button key={s.id} type="button" className="th-risk-row" style={{ height: ROW }} onClick={() => { set(false); onOpen(s.id) }} data-tip={`${usd(s.clock.rate)} a day, ${fmtDay(s.clock.due)} to ${fmtDay(s.doneAt)}`}>
                <span>{s.label}</span><b>{usd(s.risk.total)}</b>
                <svg width={W} height="20" aria-hidden="true">
                  <defs><linearGradient id={`${id}${s.id}`} gradientUnits="userSpaceOnUse" x1={a} x2={b} y1="0" y2="0"><stop offset="0" stopColor="#f2a02a" /><stop offset=".45" stopColor="#e5562a" /><stop offset="1" stopColor="#b52835" /></linearGradient></defs>
                  <path d={`M0 10H${W}`} stroke="var(--ty-line)" />
                  {cut > a && <rect x={a} y={10 - h / 2} width={cut - a} height={h} rx="2" fill={`url(#${id}${s.id})`} />}
                  {b > cut && <rect x={cut + 0.5} y={10 - h / 2} width={b - cut - 0.5} height={h} rx="2" fill={`url(#${id}${s.id})`} fillOpacity=".2" stroke={`url(#${id}${s.id})`} strokeWidth="1" />}
                </svg>
              </button>
            )
          })}
          {m.ships.length > 0 && <div className="th-risk-now" style={{ left: now }}><i /></div>}
          {m.ships.length > 0 && <footer><span style={{ width: Math.max(74, Math.min(W - 84, now)) }}><b>{usd(m.soFar)}</b>so far</span><span><b>{usd(m.toCome)}</b>to come</span></footer>}
          <span className="th-risk-save"><Button kind="ghost" size="sm" icon={DownloadIcon} tip="Save as Excel" aria-label="Save as Excel" onClick={() => saveRisk(w).then(() => toast("Excel file saved"))} /></span>
        </div>
      </Pop>
    </>
  )
}
