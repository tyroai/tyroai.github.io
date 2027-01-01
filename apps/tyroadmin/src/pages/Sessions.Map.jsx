// Yerler: girişlerin şehir şehir dağılımı. Daire büyüdükçe giriş çok; turuncu halka o şehirden şüpheli giriş geldi demek.
import { useMemo } from "react"
import { CITIES } from "@tyro/world/cities.js"
import shapes from "@tyro/world/provinces.json"
import { go, num, useSize } from "@tyro/ui"

const W = 1000, K = Math.cos((39 * Math.PI) / 180), LON = [25.6, 44.9], LAT = [42.15, 35.75], SX = W / (LON[1] - LON[0]), SY = SX / K, H = (LAT[0] - LAT[1]) * SY
const P = (lon, lat) => [(lon - LON[0]) * SX, (LAT[0] - lat) * SY]
/** Küçük adacıklar atlanır: sınır çizgileri sade kalsın */
const path = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates).map((p) => p[0]).filter((r) => r.length > 12).map((r) => `M${r.map(([a, b]) => P(a, b).map((v) => v.toFixed(1)).join(" ")).join("L")}Z`).join("")

export function Places({ rows }) {
  const [ref, { w }] = useSize(), land = useMemo(() => shapes.features.map((f) => path(f.geometry)), []), k = w ? w / W : 1
  const list = [...rows.reduce((m, s) => { const x = m.get(s.city) ?? { n: 0, who: new Set(), odd: 0 }; x.n++; x.who.add(s.who); x.odd += s.odd?.kind === "yer"; return m.set(s.city, x) }, new Map())].map(([city, x]) => ({ city, ...x, at: CITIES.find((c) => c.name === city) })).sort((a, b) => b.n - a.n), top = list[0]?.n ?? 1, seen = list.filter((x) => x.at)
  const open = (city) => go("oturumlar", { gorunum: "liste", sehir: city })
  // Ad, dairenin boş yanına yazılır: sağ, sol, üst, alt. Yer yoksa yalnız ipucunda okunur
  const radius = (x) => 7 + Math.sqrt(x.n / top) * 20, rings = seen.map((x) => { const [px, py] = P(x.at.lon, x.at.lat), r = radius(x) + 2; return { x: px * k - r, y: py * k - r, w: r * 2, h: r * 2 } }), boxes = [...rings], side = new Map()
  for (const x of seen) { const [a, b] = P(x.at.lon, x.at.lat), px = a * k, py = b * k, r = radius(x), lw = x.city.length * 7.4 + 12 + num(x.n).length * 7, hit = [["sag", px + r + 8, py - 9], ["sol", px - r - 8 - lw, py - 9], ["ust", px - lw / 2, py - r - 21], ["alt", px - lw / 2, py + r + 3]].find(([, bx, by]) => bx >= 0 && bx + lw <= w && by >= -8 && !boxes.some((o) => bx < o.x + o.w && bx + lw > o.x && by < o.y + o.h && by + 18 > o.y)); if (hit) { side.set(x.city, hit[0]); boxes.push({ x: hit[1], y: hit[2], w: lw, h: 18 }) } }
  return <div className="ot-yer"><div ref={ref} className="ot-harita" style={{ height: w ? H * k : undefined }}>{w > 0 && <>
    <svg viewBox={`0 0 ${W} ${H}`} width={w} height={H * k} aria-hidden="true">{land.map((d, i) => <path key={i} d={d} />)}</svg>
    {[...seen].reverse().map((x) => { const [px, py] = P(x.at.lon, x.at.lat), r = radius(x); return <button key={x.city} type="button" style={{ left: px * k, top: py * k, "--r": `${r}px` }} data-odd={x.odd > 0 || undefined} data-tip={`${x.city}: ${num(x.n)} oturum, ${x.who.size} kişi${x.odd ? `, ${x.odd} şüpheli` : ""}`} aria-label={`${x.city}, ${x.n} oturum`} onClick={() => open(x.city)}><i />{side.has(x.city) && w > 480 && <span data-y={side.get(x.city)}>{x.city} <b>{num(x.n)}</b></span>}</button> })}
  </>}</div>{w > 0 && w <= 480 && <ul>{seen.slice(0, 6).map((x) => <li key={x.city}><button type="button" onClick={() => open(x.city)}><b>{x.city}</b><span>{num(x.n)}</span></button></li>)}</ul>}</div>
}
