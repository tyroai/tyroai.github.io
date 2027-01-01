import { useRef } from "react"
import { clamp, monthYear, money } from "@tyro/ui"
import { monthDate } from "@/state/index.js"

/** Ay şeridi: her ay bir çubuk, boyu tutar. Tıkla, sürükle ya da ok tuşlarıyla gez. data: [{ m, v }] · value: ay sırası | null · clear: seçiliye basınca kalksın */
export function Months({ data, value, onChange, clear, label = "Ay", width = 184 }) {
  const box = useRef(null), drag = useRef(false), top = Math.max(...data.map((d) => d.v), 1), at = (e) => { const r = box.current.getBoundingClientRect(); return data[clamp(Math.floor(((e.clientX - r.left) / r.width) * data.length), 0, data.length - 1)].m }
  const text = value == null ? "Bütün aylar" : monthYear(monthDate(value))
  return (
    <div ref={box} className="gg-months" style={{ width }} role="slider" tabIndex={0} aria-label={label} aria-valuemin={data[0].m} aria-valuemax={data[data.length - 1].m} aria-valuenow={value ?? data[data.length - 1].m} aria-valuetext={text}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = true; const m = at(e); onChange(clear && m === value ? null : m) }} onPointerMove={(e) => { if (drag.current) { const m = at(e); if (m !== value && e.buttons && Math.abs(e.movementX) > 0) onChange(m) } }} onPointerUp={() => { drag.current = false }}
      onKeyDown={(e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); onChange(clamp((value ?? data[data.length - 1].m) + d, data[0].m, data[data.length - 1].m)) } else if (clear && (e.key === "Backspace" || e.key === "Delete")) onChange(null) }}>
      {data.map((d) => <i key={d.m} data-on={d.m === value || undefined} data-tip={`${monthYear(monthDate(d.m))}, ${money(d.v)}`} style={{ "--h": `${Math.max(8, (d.v / top) * 100)}%` }} />)}
    </div>
  )
}
