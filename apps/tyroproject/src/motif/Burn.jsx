// Bütçe yanması: harcanan mürekkep, kalan ışık, tavan ince bir tel. Tavanı aşan kısım kızarır.
import { useId, useState } from "react"
import { NowOrb, area, curve, hideTip, linear, money, showTip, tipBox, useReveal, useSize } from "@tyro/ui"
import { NOW, when } from "../state/index.js"

/** dol: kutunun boyunu doldur */
export function Burn({ b, dol }) {
  const [ref, { w: W, h: room }] = useSize(), id = `b${useId().replace(/[^a-z0-9]/gi, "")}`, p = useReveal(900, W > 0 ? 1 : 0), [on, setOn] = useState(null), H = dol ? Math.max(128, room - 4) : 128
  const rows = b.weeks, top = Math.max(b.cap, b.eac, rows.at(-1).plan) * 1.08, x = linear([rows[0].w - 1, rows.at(-1).w], [0, W - 8]), y = linear([0, top], [H - 8, 10])
  const now = Math.max(rows[0].w - 1, Math.min(NOW - 1, rows.at(-1).w)), past = [[x(rows[0].w - 1), y(0)], ...rows.filter((r) => r.w < 0).map((r) => [x(r.w), y(r.spent)]), ...(rows.some((r) => r.w === 0) && rows[0].w <= 0 ? [[x(now), y(b.spent)]] : [])]
  const ahead = [[x(now), y(b.spent)], ...rows.filter((r) => r.w >= 0).map((r) => [x(r.w), y(r.ahead)])], cap = y(b.cap)
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(), k = Math.max(0, Math.min(rows.length - 1, Math.round(x.invert(e.clientX - r.left)) - rows[0].w)), q = rows[k], v = q.w < 0 ? q.spent : q.ahead ?? q.spent; setOn({ x: x(q.w), y: y(v) }); showTip(r.left + x(q.w), r.top + y(Math.max(v, q.plan)), tipBox(when(q.w * 7), [[q.w < 0 ? "Harcanan" : "Beklenen", money(v), q.w < 0 ? "var(--ty-ink)" : "var(--ty-light)"], ["Plan", money(q.plan), "var(--ty-ink-4)"], ...b.buys.filter((z) => z.w === q.w).map((z) => [z.name, money(z.v)])])) }
  return (
    <div ref={ref} style={{ height: dol ? "100%" : H }}>
      {W > 0 && (
        <svg width={W} height={H} style={{ overflow: "visible", display: "block" }} role="img" aria-label={`Beklenen harcama ${money(b.eac)}, tavan ${money(b.cap)}`} onPointerMove={move} onPointerLeave={() => { setOn(null); hideTip() }}>
          <defs>
            <linearGradient id={`${id}i`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--ty-ink)" }} stopOpacity=".2" /><stop offset="1" style={{ stopColor: "var(--ty-ink)" }} stopOpacity="0" /></linearGradient>
            <linearGradient id={`${id}l`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--ty-light-hi)" }} stopOpacity=".55" /><stop offset="1" style={{ stopColor: "var(--ty-light-hi)" }} stopOpacity="0" /></linearGradient>
            <clipPath id={`${id}c`}><rect x="-4" y="-20" width={W * p + 8} height={H + 30} /></clipPath><clipPath id={`${id}o`}><rect x="0" y="-20" width={W} height={cap + 20} /></clipPath>
          </defs>
          <g clipPath={`url(#${id}c)`} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={curve([[x(rows[0].w - 1), y(0)], ...rows.map((r) => [x(r.w), y(r.plan)])])} stroke="var(--ty-ink-4)" strokeWidth="1.25" strokeDasharray="1.5 4.5" />
            <path d={area(ahead, ahead.map(([a]) => [a, H]))} fill={`url(#${id}l)`} />
            <path d={curve(ahead)} stroke="var(--ty-light-hi)" strokeWidth="7" strokeOpacity=".34" /><path d={curve(ahead)} stroke="var(--ty-light)" strokeWidth="1.9" />
            {b.bust && <g clipPath={`url(#${id}o)`}><path d={curve(ahead)} stroke="var(--ty-bad)" strokeWidth="8" strokeOpacity=".2" /><path d={curve(ahead)} stroke="var(--ty-bad)" strokeWidth="2.2" /></g>}
            {past.length > 1 && <><path d={area(past, past.map(([a]) => [a, H]))} fill={`url(#${id}i)`} /><path d={curve(past)} stroke="var(--ty-ink)" strokeWidth="2" style={{ filter: "drop-shadow(1.5px 4px 3px rgb(15 15 28 / .28))" }} /></>}
          </g>
          <line x1="0" x2={W} y1={cap} y2={cap} stroke="var(--ty-ink)" strokeWidth="1" strokeOpacity=".55" /><text x="0" y={cap - 6} fontSize="12" fill="var(--ty-ink-3)">Tavan {money(b.cap)}</text>
          {b.buys.map((q) => { const r = rows.find((z) => z.w === q.w); return r && <circle key={q.w} cx={x(q.w)} cy={y(q.w < 0 ? r.spent : r.ahead ?? r.spent)} r="3.2" fill="var(--ty-paper)" stroke={q.w < 0 ? "var(--ty-ink)" : "var(--ty-light)"} strokeWidth="1.6" opacity={p} /> })}
          {p === 1 && past.length > 1 && rows.at(-1).w >= 0 && <NowOrb x={x(now)} y={y(b.spent)} r={6} />}
          {on && <circle cx={on.x} cy={on.y} r="4" fill="var(--ty-ink)" stroke="var(--ty-paper)" strokeWidth="2" />}
          <rect width={W} height={H} fill="transparent" />
        </svg>
      )}
    </div>
  )
}
