// Sonuçlar: hangi afiş kaç tık getirdi, haftadan haftaya nasıl gitti, en iyisi yeniden kullanılsın.
import { useState } from "react"
import { Button, day, iso, num, useSize, useTheme } from "@tyro/ui"
import { axis, Card, marks, Up } from "@tyro/ui/look.jsx"
import { Bar, Strip } from "@tyro/ui/work.jsx"
import { Banner } from "../cards/index.jsx"
import { campaignTotals } from "../state/index.js"
import { month30, weeks } from "./Campaign.model.js"

export function Results({ list, open, reuse }) {
  const [theme] = useTheme(), dark = theme === "dark", [hot, setHot] = useState(null), m = month30(), all = list.map((c) => ({ c, ...campaignTotals(c.id) })).filter((x) => x.sent).sort((a, b) => b.clicks - a.clicks), top = Math.max(1, all[0]?.clicks ?? 0), best = [...all].sort((a, b) => b.rate - a.rate)[0]
  if (!all.length) return <Card><p className="fw-bos">Yayına çıkan afiş olunca sonuçları burada görünür</p></Card>
  const rate = m.sent ? m.clicks / m.sent : 0, was = m.wasSent ? m.was / m.wasSent : 0
  return (
    <div className="sgc-sonuc">
      <Strip items={[
        { id: "tik", name: "Afişe basan", v: num(m.clicks), up: m.was > 0 && <Up v={m.clicks / m.was - 1} d={0} />, note: "önceki aya göre" },
        { id: "oran", name: "Bin iletide tık", v: num(rate * 1000, 1), up: was > 0 && <Up v={rate / was - 1} d={0} />, note: "önceki aya göre" },
        { id: "ileti", name: "Giden ileti", v: num(m.sent), note: "son 30 günde" },
      ]} />
      <div className="fw-iki" style={{ "--yan": "25rem" }}>
        <Card light="sonuclar" name="Hangi afiş kaç tık getirdi?"><div className="fw-govde"><ul className="fw-sira sgc-sira" style={{ "--k": "7rem minmax(9rem,1.3fr) minmax(4rem,1fr) 4rem" }} onMouseLeave={() => setHot(null)}>{all.map(({ c, clicks, rate: q }) => <li key={c.id}><button type="button" data-light={`afis-${c.id}`} data-tip={`${day(c.start)} – ${day(c.end)}, bin iletide ${num(q * 1000, 1)} tık`} onMouseEnter={() => setHot(c.id)} onFocus={() => setHot(c.id)} onBlur={() => setHot(null)} onClick={() => open(c.id)}><span className="sgc-kucuk" data-olcek=""><Banner campaign={c} dark={dark} /></span><b className="sgc-adi">{c.title}</b><Bar v={clicks / top} tone={hot === c.id ? "var(--fv-cast)" : undefined} /><em>{num(clicks)} tık</em></button></li>)}</ul></div></Card>
        <div className="fw-yig" style={{ "--r": "minmax(0,1fr) auto" }}>
          <Card name="Haftalık tık" side={hot ? <span className="ty-s ty-2 ty-cut">{list.find((c) => c.id === hot)?.title}</span> : null}><Weeks hot={hot} /></Card>
          <Card name="En çok ilgi gören" light="en-iyi" className="sgc-eniyi"><button type="button" className="sgc-on" data-olcek="" aria-label={best.c.title} onClick={() => open(best.c.id)}><Banner campaign={best.c} dark={dark} /></button><footer><p><b>{best.c.title}</b><small>Bin iletide {num(best.rate * 1000, 1)} tık</small></p><Button onClick={() => reuse(best.c)}>Yeniden kullan</Button></footer></Card>
        </div>
      </div>
    </div>
  )
}
/** Hafta sütunları; listede üstüne gelinen afişin payı koyu */
function Weeks({ hot }) {
  const [ref, { w, h }] = useSize(), [at, setAt] = useState(null), list = weeks(), top = Math.max(...list.map((x) => x.v), 1) * 1.08, L = 40, R = 14, T = 12, B = 26, step = (w - L - R) / list.length, Y = (v) => T + (1 - v / top) * (h - T - B), bw = Math.min(22, step * 0.62), read = axis(num)
  const col = (i, v, fill) => { const q = Y(0) - Y(v); return q > 0.5 && <path fill={fill} d={`M${L + (i + 0.5) * step - bw / 2} ${Y(0)}v${-Math.max(0, q - 4)}q0-${Math.min(4, q)} 4-${Math.min(4, q)}h${bw - 8}q4 0 4 ${Math.min(4, q)}v${Math.max(0, q - 4)}Z`} /> }
  return (
    <div ref={ref} className="fv-cizgi sgc-hafta" onMouseLeave={() => setAt(null)}>{w > 0 && h > 60 && <>
      <svg width={w} height={h} role="img" aria-label="Son haftalarda afişe basılma">
        {marks(top, 3).map((v) => <g key={v}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} className="fv-izgara" /><text x={L - 8} y={Y(v) + 4} textAnchor="end" className="fv-eks">{read(v)}</text></g>)}
        {list.map((x, i) => <g key={i}>{col(i, x.v, hot ? "var(--fv-rest)" : at === i ? "var(--fv-cast)" : "var(--fv-bar)")}{hot && col(i, x.of[hot] ?? 0, "var(--fv-cast)")}{(list.length - 1 - i) % 4 === 1 && <text x={L + (i + 0.5) * step} y={h - 7} textAnchor="middle" className="fv-eks">{day(iso(x.d))}</text>}</g>)}
      </svg>
      <div className="fv-hits" style={{ left: L, right: R }}>{list.map((x, i) => <button key={i} type="button" tabIndex={-1} aria-label={`${day(iso(x.d))} haftası, ${num(x.v)} tık`} data-tip={`${day(iso(x.d))} haftası: ${num(x.v)} tık`} onMouseEnter={() => setAt(i)} />)}</div>
    </>}</div>
  )
}
