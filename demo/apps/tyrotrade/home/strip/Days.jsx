// Önümüzdeki günler bir gelgit: suyun yüksekliği o gün yanan para, üstündeki direkler yanaşma, laycan, belge ve teklifler.
// Seni isteyen olayın feneri yanar ve suya yansır; gerisi karanlık direk.
import { useId, useMemo } from "react"
import { hideTip, money, NowOrb, showTip, usePhone, useReveal, useSize, useSpring } from "@tyro/ui"
import { daysAhead, useWatch } from "../state/model.js"
import { moment } from "../state/view.js"
import { DAY, fmtDay, fmtDayLong, fmtDayShort, fmtTime, HOUR } from "../state/time.js"
import { tx } from "../state/words.js"
import { Glyph } from "./glyphs.jsx"
import { levelAt, spentOn, spread, surface, tideOf } from "./tide.js"
import "./strip.css"

const usd = (v) => money(v, "USD"), H = 112, FLOOR = H - 23, BUOY = 28
const WEIGHT = { demurrage: 0, berth: 1, laycanEnd: 2, document: 3, offer: 4, arrive: 5, loading: 6, laycan: 7, finish: 8 }

export function Days({ onOpen }) {
  const w = useWatch(), phone = usePhone()
  const [box, { w: width }] = useSize()
  const id = `d${useId().replace(/[^a-z0-9]/gi, "")}`
  const hover = moment.use((m) => m.hover), at = moment.use((m) => m.at)
  const p = useReveal(1000, width > 0 ? 1 : 0)
  const n = phone ? 7 : 10, t0 = w.today, t1 = t0 + n * DAY
  const x = (t) => ((t - t0) / (n * DAY)) * width
  const steps = useMemo(() => tideOf(w.ships, t0, t1), [w.ships, t0, t1])
  const top = Math.max(60000, ...steps.map((s) => s.v))
  // Karar verilince su yumuşakça iner
  const vs = useSpring(Array.from({ length: n * 4 + 1 }, (_, i) => { const t = t0 + i * DAY / 4; return steps.reduce((v, s) => (s.t <= t + DAY / 8 ? s.v : v), steps[0].v) }), { stiffness: 90, damping: 18 })
  const live = useMemo(() => vs.map((v, i) => ({ t: t0 + i * DAY / 4, v })), [vs.join()]) // eslint-disable-line
  const y = (v) => FLOOR - 8 - (v / top) * 36
  const events = useMemo(() => {
    const list = daysAhead(w, n).sort((a, b) => WEIGHT[a.kind] - WEIGHT[b.kind]).slice(0, phone ? 9 : 24)
    const out = spread(list.map((e) => ({ ...e, x: x(Math.max(e.at, w.now)) })), phone ? 32 : BUOY + 5, 18, width - 18)
    // Uyarıların adı yazılır; iki ad değecekse önemli olan kalır, öteki ipucunda
    const named = [], wide = (e) => (w.byId[e.ship].label.length + 2) * 6.2, left = (e) => (e.x < 64 ? e.x - 14 : e.x > width - 64 ? e.x + 14 - wide(e) : e.x - wide(e) / 2)
    for (const e of out.filter((q) => q.warn).sort((a, b) => WEIGHT[a.kind] - WEIGHT[b.kind])) if (named.every((q) => left(e) > left(q) + wide(q) || left(q) > left(e) + wide(e))) { e.name = w.byId[e.ship].label; named.push(e) }
    return out
  }, [w, width, n, phone]) // eslint-disable-line
  const line = width > 0 ? surface(live.filter((s, i, a) => !i || Math.abs(s.v - a[i - 1].v) > 1), x, y, width) : ""
  const tell = (e, day) => showTip(e.clientX, e.currentTarget.getBoundingClientRect().top + 38, <div><b>{fmtDayLong(day)}</b><dl><dt>{tx("Demuraj", "Demurrage")}</dt><dd>{usd(spentOn(w.ships, day))}</dd></dl></div>)
  return (
    <section ref={box} className="th-tide" data-light="watch-days" aria-label={tx("Önümüzdeki günler", "Next days")} style={{ height: H }}>
      {width > 0 && <>
        <svg width={width} height={H} aria-hidden="true" style={p < 1 ? { maskImage: `linear-gradient(90deg, #000 ${p * 125 - 25}%, transparent ${p * 125}%)` } : undefined}>
          <defs>
            <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ty-light-hi)" stopOpacity=".55" /><stop offset=".5" stopColor="var(--ty-light)" stopOpacity=".16" /><stop offset="1" stopColor="var(--ty-light)" stopOpacity=".03" /></linearGradient>
            <linearGradient id={`${id}h`} gradientUnits="userSpaceOnUse" x1="0" y1={y(top)} x2="0" y2={y(0)}><stop offset="0" stopColor="#e5482a" /><stop offset=".45" stopColor="#f0952c" /><stop offset="1" stopColor="#f0952c" stopOpacity="0" /></linearGradient>
            <clipPath id={`${id}c`}><path d={`${line}V${FLOOR}H0Z`} /></clipPath>
          </defs>
          <g>
            <path d={`${line}V${FLOOR}H0Z`} fill={`url(#${id}w)`} />
            <g clipPath={`url(#${id}c)`} fill="none" stroke="var(--ty-light)">{[5, 12, 21, 32].map((d, i) => <path key={d} d={line} transform={`translate(0 ${d})`} strokeOpacity={0.34 - i * 0.08} />)}</g>
            <path d={line} fill="none" stroke={`url(#${id}h)`} strokeWidth="7" opacity=".16" /><path d={line} fill="none" stroke="var(--ty-light)" strokeWidth="1.500" strokeOpacity=".55" /><path d={line} fill="none" stroke={`url(#${id}h)`} strokeWidth="2" />
          </g>
        </svg>
        {Array.from({ length: n }, (_, i) => {
          const day = t0 + i * DAY, on = at != null && at >= day && at < day + DAY
          return (
            <button key={i} type="button" className="th-day" data-on={on || undefined} data-rest={[0, 6].includes(new Date(day).getUTCDay()) || undefined} style={{ left: x(day), width: width / n }} aria-label={tx(`${fmtDayLong(day)}, ${usd(spentOn(w.ships, day))} demuraj. Bu günü göster.`, `${fmtDayLong(day)}, ${usd(spentOn(w.ships, day))} demurrage. Show this day.`)}
              onPointerMove={(e) => e.pointerType !== "touch" && tell(e, day)} onPointerLeave={hideTip} onClick={() => moment.set({ at: i === 0 || on ? null : day + 12 * HOUR })}>
              <span>{i === 0 ? tx("Bugün", "Today") : phone ? fmtDay(day).split(" ")[0] : fmtDayShort(day)}</span>
            </button>
          )
        })}
        <svg className="th-tide-now" width="20" height="26" style={{ left: x(w.now) - 10, top: levelAt(live, x, y, x(w.now)) - 10 }} aria-hidden="true"><NowOrb x={10} y={10} r={6} /></svg>
        <ul>
          {events.map((e) => (
            <li key={e.id} data-lit={e.warn || undefined} data-dim={(hover && hover !== e.ship) || undefined} style={{ left: e.x, top: levelAt(live, x, y, e.x), "--d": `${Math.round((e.x / width) * 560)}ms` }}>
              <button type="button" className="th-buoy" data-warn={e.warn || undefined} data-on={hover === e.ship || undefined}
                data-tip={`${w.byId[e.ship].label}. ${e.text}, ${fmtTime(e.at)}`} aria-label={`${w.byId[e.ship].label}. ${e.text}, ${fmtTime(e.at)}`}
                onPointerEnter={(ev) => ev.pointerType !== "touch" && moment.set({ hover: e.ship })} onPointerLeave={() => moment.set({ hover: null })} onFocus={() => moment.set({ hover: e.ship })} onBlur={() => moment.set({ hover: null })}
                onClick={() => { hideTip(); onOpen(e.ship) }}><Glyph kind={e.kind} mode={w.byId[e.ship].mode} /></button>
              {e.name && !phone && <span className="th-buoy-name" data-edge={e.x < 64 ? "start" : e.x > width - 64 ? "end" : undefined}>{e.name}</span>}
            </li>
          ))}
        </ul>
        {!events.length && <p className="th-calm">{tx("Sular sakin", "Calm water")}</p>}
      </>}
    </section>
  )
}
