// Kabartma Türkiye haritası: ilin yüksekliği ve rengi bir ölçüyü, iğne bir yeri söyler. Yakın iğneler sayıyla birleşir, basınca yaklaşır.
// Her il, yan duvarı ve üst yüzüyle bir bloktur; kuzeyden güneye çizilir ki öndeki arkadakini doğru örtsün.
import { useLayoutEffect, useMemo, useRef } from "react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import { Button, isCalm, useSize } from "@tyro/ui"
import { REGIONS } from "@tyro/world"
import { CITIES } from "@tyro/world/cities.js"
import { BOUNDS, SHAPES, shapeOf } from "@/data/geo.js"

const KX = Math.cos((39 * Math.PI) / 180), px = (lon) => (lon - BOUNDS[0]) * KX * 100, py = (lat) => (BOUNDS[3] - lat) * 100
const PATHS = SHAPES.map((s) => ({ plate: s.plate, name: s.name, d: s.polys.map((p) => p.map((ring) => `M${ring.map(([x, y]) => `${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join("L")}Z`).join("")).join("") }))
/** Dikey ölçek: 1 eğik bakış, küçüldükçe harita yatar */
const TILT = 1
const near = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`
/** Bloklar: üst yüz ve güneye bakan kenarlar (batıya dönük olan aydınlık, doğuya dönük olan gölgeli) */
const BLOCKS = SHAPES.map((s, i) => {
  const west = [], east = []
  for (const poly of s.polys) poly.forEach((ring) => {
    const r = ring.map(([x, y]) => [px(x), py(y)]); let area = 0
    for (let k = 0; k < r.length - 1; k++) area += r[k][0] * r[k + 1][1] - r[k + 1][0] * r[k][1]
    const sign = area > 0 ? 1 : -1
    for (let k = 0; k < r.length - 1; k++) { const [a, b] = [r[k], r[k + 1]], ny = -(b[0] - a[0]) * sign, nx = (b[1] - a[1]) * sign; if (ny > 0) (nx < 0 ? west : east).push([a, b]) }
  })
  return { ...PATHS[i], west, east, foot: py(s.box[1]) * 0.35 + py((s.box[1] + s.box[3]) / 2) * 0.65 }
}).sort((a, b) => a.foot - b.foot)
/** Kenarların aşağı inen duvarı: üstte h, altta z yüksekliği */
const wall = (edges, h, z = 0) => edges.map(([a, b]) => `M${near(a[0], a[1] - h)}L${near(b[0], b[1] - h)}L${near(b[0], b[1] - z)}L${near(a[0], a[1] - z)}Z`).join("")
const MASS = PATHS.map((p) => p.d).join("")
const regionOf = new Map(CITIES.map((c) => [c.plate, c.region]))
const boxOf = (plates) => { const b = [1e9, 1e9, -1e9, -1e9]; for (const p of plates) { const x = shapeOf.get(p)?.box; if (!x) continue; b[0] = Math.min(b[0], px(x[0])); b[1] = Math.min(b[1], py(x[3])); b[2] = Math.max(b[2], px(x[2])); b[3] = Math.max(b[3], py(x[1])) } return b }
const ALL = boxOf(SHAPES.map((s) => s.plate)), REGION = Object.fromEntries(REGIONS.map((r) => [r, boxOf(CITIES.filter((c) => c.region === r).map((c) => c.plate))]))
/** Ölçüyü beş basamağa böler: shade(değer / en büyük) */
export const SHADES = [0, 1, 2, 3, 4, 5].map((i) => `var(--fr-m${i})`)
export const shade = (k) => (k > 0 ? SHADES[1 + Math.min(4, Math.floor(Math.sqrt(k) * 4.999))] : SHADES[0])
/** İlin kendi biçimi: sıralama listelerinde simge yerine */
export function Silhouette({ plate, s = 36, tone = "var(--fv-bar)" }) { const b = boxOf([plate]), w = b[2] - b[0], h = b[3] - b[1], m = Math.max(w, h); return <svg width={s} height={s} viewBox={`${b[0] - (m - w) / 2 - m * 0.04} ${b[1] - (m - h) / 2 - m * 0.04} ${m * 1.08} ${m * 1.08}`} aria-hidden="true" style={{ flex: "none" }}><path d={PATHS.find((p) => p.plate === plate)?.d} fill={tone} /></svg> }

/**
 * fill(plaka) → renk · rise(plaka) → yükseklik 0..1 · tags: [{ plate, text }] haritada adı yazan iller · tip(plaka) → ipucu · picked: seçili il · region: seçili bölge · onProvince(plaka)
 * pins: [{ id, lon, lat, tone, label, tip, big }] · pinned · onPin(id) · onBack: uzaklaş · legend: [az, çok] · near: iğne adları görünsün
 */
export function Turkey({ fill, rise, tags, tip, picked, region, onProvince, pins = [], pinned, onPin, onBack, legend, label = "Türkiye haritası", zoom = true, extra }) {
  const [ref, { w, h }] = useSize(), box = picked && zoom ? boxOf([picked]) : region && zoom ? REGION[region] : ALL, bw = box[2] - box[0], bh = box[3] - box[1], pad = picked || region ? 0.8 : 0.965, k = w && h ? Math.min((w * pad) / bw, (h * pad) / bh / TILT) : 1, tx = w / 2 - ((box[0] + box[2]) / 2) * k, ty = h / 2 - ((box[1] + box[3]) / 2) * k * TILT + (h > 300 ? 10 : legend ? -7 : 4)
  // Yükseklik piksel olarak düşünülür, yakınlaşınca blok kule gibi uzamaz
  const tall = Math.min(46, Math.max(10, w * 0.058)) * (picked || region ? 1.25 : 1), up = useMemo(() => new Map(BLOCKS.map((b) => { const v = Math.max(0, Math.min(1, rise?.(b.plate) ?? 0)); return [b.plate, v > 0 ? (0.14 + 0.86 * v ** 0.62) * tall : 0] })), [rise, tall]), base = Math.max(4, Math.min(11, w * 0.014))
  const lift = (plate) => up.get(plate) ?? 0, art = useRef(null), was = useRef(null)
  useLayoutEffect(() => {
    const g = art.current; if (!g || !k) return undefined
    const to = BLOCKS.map((b) => lift(b.plate) / k / TILT), low = -base / k / TILT, from = was.current ?? to.map(() => 0), tops = g.querySelectorAll(".il"), ws = g.querySelectorAll(".dw"), es = g.querySelectorAll(".de")
    const draw = (q) => { const now = to.map((v, i) => from[i] + (v - from[i]) * q); BLOCKS.forEach((b, i) => { tops[i].setAttribute("transform", `translate(0 ${(-now[i]).toFixed(2)})`); ws[i].setAttribute("d", wall(b.west, now[i], low)); es[i].setAttribute("d", wall(b.east, now[i], low)) }); was.current = now }
    if (isCalm()) { draw(1); return undefined }
    let id, t0 = 0
    const step = (t) => { t0 ||= t; const q = Math.min(1, (t - t0) / 620); draw(1 - (1 - q) ** 3); if (q < 1) id = requestAnimationFrame(step) }
    draw(0); id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [up, k, w > 0]) // eslint-disable-line
  const groups = useMemo(() => {
    const out = [], reach = picked ? 15 : region ? 17 : 19
    for (const p of pins) { const x = px(p.lon) * k + tx, y = py(p.lat) * k * TILT + ty - lift(p.plate), g = p.id === pinned ? null : out.find((q) => !q.solo && Math.hypot(q.x - x, q.y - y) < reach); if (g) { g.items.push(p); g.x = (g.x * (g.items.length - 1) + x) / g.items.length; g.y = (g.y * (g.items.length - 1) + y) / g.items.length } else out.push({ x, y, items: [p], solo: p.id === pinned }) }
    return out
  }, [pins, k, tx, ty, pinned, up]) // eslint-disable-line
  const clear = new Set(); { const put = []; for (const g of groups) { if (g.items.length > 1) continue; const half = g.items[0].label.length * 3.4 + 4, box2 = [g.x - half, g.y + 6, g.x + half, g.y + 26]; if (put.every((b) => b[2] < box2[0] || b[0] > box2[2] || b[3] < box2[1] || b[1] > box2[3]) && groups.every((q) => q === g || q.x < box2[0] - 6 || q.x > box2[2] + 6 || q.y < box2[1] - 4 || q.y > box2[3] + 4)) { put.push(box2); clear.add(g) } } }
  const alone = groups.filter((g) => g.items.length === 1).length, names = picked || (region && alone < 26)
  // İl adları: en yüksekten başlar, iğneye ya da başka ada değen yazılmaz
  const named = useMemo(() => {
    if (!tags || picked || w < 420) return []
    const put = groups.map((g) => [g.x - 13, g.y - 13, g.x + 13, g.y + 13]), out = []
    for (const t of tags) {
      const b = shapeOf.get(t.plate).box, name = BLOCKS.find((q) => q.plate === t.plate).name, x = px((b[0] + b[2]) / 2) * k + tx, y = py((b[1] + b[3]) / 2) * k * TILT + ty - lift(t.plate), half = (name.length + String(t.text).length) * 3.35 + 13
      for (const [dx, dy] of [[0, 27], [0, -27], [half + 16, 0], [-half - 16, 0], [0, 40], [0, -40]]) { const q = [x + dx - half, y + dy - 11, x + dx + half, y + dy + 11]; if (q[0] > 2 && q[2] < w - 2 && q[1] > 2 && put.every((o) => o[2] < q[0] || o[0] > q[2] || o[3] < q[1] || o[1] > q[3])) { put.push(q); out.push({ ...t, name, x: x + dx, y: y + dy }); break } }
    }
    return out
  }, [groups, tags, picked, w, k, tx, ty]) // eslint-disable-line
  return (
    <div ref={ref} className="fr-harita">
      {w > 0 && <><svg role="group" aria-label={label}><g ref={art} className="kat" style={{ transform: `translate(${tx}px, ${ty}px) scale(${k}, ${k * TILT})` }}>
        <g className="kiyi" aria-hidden="true">{[3, 2, 1].map((i) => <path key={i} d={MASS} data-i={i} />)}</g><path className="golge" d={MASS} aria-hidden="true" transform={`translate(${6 / k} ${(base + 11) / k})`} />
        {BLOCKS.map((p) => { const dim = (region && regionOf.get(p.plate) !== region) || undefined; return <g key={p.plate} className="blok" data-sol={dim} style={{ "--il": fill(p.plate) }}><path className="dw" /><path className="de" /><path className="il" d={p.d} data-on={p.plate === picked || undefined} data-tip={tip?.(p.plate)} data-light={`il-${p.plate}`} onClick={onProvince && (() => onProvince(p.plate))} /></g> })}</g></svg>
        {groups.map((g) => { const one = g.items.length === 1 && g.items[0], id = one ? one.id : g.items.map((i) => i.id).join("-"); if (g.x < -20 || g.y < -20 || g.x > w + 20 || g.y > h + 20) return null
          return <button key={id} type="button" className="fr-igne" data-kume={!one || undefined} data-on={one && one.id === pinned || undefined} data-light={one ? `igne-${one.id}` : undefined} style={{ "--tone": one ? one.tone : undefined, transform: `translate(${g.x}px, ${g.y}px)` }} data-tip={one ? one.tip ?? one.label : `${g.items.length} kayıt: ${g.items.slice(0, 4).map((i) => i.label).join(", ")}${g.items.length > 4 ? "…" : ""}`} aria-label={one ? one.label : `${g.items.length} kayıt`} onClick={() => (one ? onPin?.(one.id) : g.items[0].plate && !picked ? onProvince?.(g.items[0].plate) : onPin?.(g.items[0].id))}>{one ? null : g.items.length}{one && ((names && clear.has(g)) || one.id === pinned) && <span>{one.label}</span>}</button> })}</>}
      {named.map((t) => <span key={t.plate} className="fr-ilad" style={{ transform: `translate(${t.x}px, ${t.y}px)` }}><b>{t.name}</b>{t.text}</span>)}
      {legend && <div className="fr-hlej"><span>{legend[0]}</span><i>{SHADES.slice(legend[2] ?? 1).map((c) => <u key={c} style={{ background: c }} />)}</i><span>{legend[1]}</span></div>}
      <div className="fr-hdug">{(picked || region) && onBack && <Button size="sm" icon={ArrowLeft01Icon} onClick={onBack}>Bütün ülke</Button>}{extra}</div>
    </div>
  )
}
/** Yalnız bir bölge: kartlarda küçük harita */
export function RegionShape({ region, fill, tip, onPick }) { const b = REGION[region], w = b[2] - b[0], h = b[3] - b[1]; return <svg className="fr-bolge" viewBox={`${b[0] - 4} ${b[1] - 4} ${w + 8} ${h + 8}`} role="group" aria-label={region}>{PATHS.filter((p) => regionOf.get(p.plate) === region).map((p) => <path key={p.plate} className="il" d={p.d} style={{ fill: fill(p.plate) }} data-tip={tip?.(p.plate)} onClick={() => onPick?.(p.plate)} />)}</svg> }
