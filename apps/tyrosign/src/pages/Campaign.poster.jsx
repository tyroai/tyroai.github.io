// Duvardaki tek afiş. Merdaneden sonrası asılı kâğıt, öncesi sonucu: aynı resim, o günkü tıklaması kadar yüksek.
import { useId, useMemo } from "react"
import { clamp, curve, day } from "@tyro/ui"
import { artUrl } from "../art/index.jsx"
import { Mark, pal } from "../brand/index.js"
import { PHASE } from "../state/index.js"

const STEP = 60, up = (v) => Math.max(STEP, Math.ceil(v / STEP) * STEP)
const art = (o) => { try { return artUrl(o) } catch { return "" } }
/** En uzun sözcük afişin enine sığsın */
const fit = (t, w) => w / (Math.max(...t.split(" ").map((x) => x.length)) * 0.62)
/** Başlık en çok üç satır: sığana dek küçülür */
const size = (t, w, h, top) => { let s = Math.min(clamp(Math.min(w / 7.4, h / 4.4), 10.5, top), fit(t, w - 22)); while (s > 10 && (t.length * s * 0.6) / (w - s * 2.2) > 2.5) s -= 0.5; return s }

/** it: { c, s, e, q0, q1, reach 0..1, pts:[{d,v}] } · g: { X, per, vert, peak } · handlers: sürükleme */
export function Poster({ it, g, dark, on, dim, light, handlers }) {
  const { c } = it, { X, vert, peak } = g, id = useId(), p = pal(c.palette, dark), t0 = X(it.s), t1 = X(it.e + 1), long = Math.max(4, t1 - t0), tall = it.q1 - it.q0, past = clamp(X(0) - t0, 0, long), rest = long - past, h = tall * it.reach
  const [W, H] = vert ? [tall, long] : [long, tall]
  const url = useMemo(() => art({ kind: c.art, seed: c.seed, palette: c.palette, w: up(W) * 2, h: up(H) * 2, dark, quiet: vert ? { x: 0, y: clamp(past / long, 0, 0.8), w: 1, h: 0.3 } : { x: clamp(past / long, 0, 0.7), y: 0, w: 0.6, h: 0.5 } }), [c.art, c.seed, c.palette, up(W), up(H), dark, vert]) // eslint-disable-line
  // Sonuç: gün gün tıklama, rayın tabanından yükselir
  const trace = useMemo(() => {
    const l = it.pts.filter((x) => x.d < 0.5); if (past < 3 || l.length < 2) return null
    const y = (v) => tall - 3 - (v / peak) * (tall * 0.74), pts = l.map((x) => [X(x.d + 0.5) - t0, y(x.v)]).filter(([x]) => x < past); if (pts.length < 2) return null
    const all = [[0, pts[0][1]], ...pts, [past, pts[pts.length - 1][1]]], line = curve(all)
    return { line, fill: `${line}L${past},${tall}L0,${tall}Z` }
  }, [it.pts, past, tall, peak, X, t0]) // eslint-disable-line
  const flip = vert ? "matrix(0 1 -1 0 0 0)" : undefined, label = `${c.title}, ${PHASE[c.phase]}, ${day(c.start)} – ${day(c.end)}`, paper = rest > 2, sheet = vert ? [h, rest] : [rest, h]
  const show = sheet[0] > 54 && sheet[1] > 40, marks = c.target.companies.length && c.target.companies.length < 4 && Math.min(...sheet) > 84 ? c.target.companies : []
  const far = clamp(((X(Math.max(0, it.s)) - X(0)) / g.reach) * 1.1, 0, 1)
  return (
    <div className="sgc-poster" data-id={c.id} data-phase={c.phase} data-on={on || undefined} data-dim={dim || undefined} data-light={light} style={{ ...(vert ? { top: t0, height: long, left: it.q0, width: tall } : { left: t0, width: long, top: it.q0, height: tall }), "--a": p.accent, "--ink": p.ink, "--g": p.ground, "--far": far.toFixed(3) }} {...handlers}>
      {trace && <svg className="sgc-trace" width={W} height={H} aria-hidden="true">
        <defs>
          <clipPath id={`${id}c`}><path d={trace.fill} transform={vert ? `translate(${tall} 0) ${flip}` : undefined} /></clipPath>
          <linearGradient id={`${id}g`} {...(vert ? { x1: 0, x2: 1, y1: 0, y2: 0 } : { x1: 0, x2: 0, y1: 1, y2: 0 })}><stop offset="0" stopColor={p.accent} stopOpacity={dark ? 0.62 : 0.5} /><stop offset="0.7" stopColor={p.accent} stopOpacity="0.1" /><stop offset="1" stopColor={p.accent} stopOpacity="0" /></linearGradient>
        </defs>
        <g className="sgc-rise"><g clipPath={`url(#${id}c)`}><image href={url} width={W} height={H} preserveAspectRatio="xMidYMid slice" /><rect width={W} height={H} fill={`url(#${id}g)`} /></g><path d={trace.line} transform={vert ? `translate(${tall} 0) ${flip}` : undefined} fill="none" stroke={p.accent} strokeWidth="1.75" strokeLinejoin="round" /></g>
      </svg>}
      {!paper && (vert ? past > 90 && W > 80 : past + Math.min(0, t0) > 110) && <b className="sgc-was" style={{ left: vert ? "0.5rem" : Math.max(0, 16 - t0) }}>{c.title}</b>}
      <button type="button" className={paper ? "sgc-sheet" : "sgc-gone"} aria-label={label} style={paper ? { ...(vert ? { left: 0, width: h, top: past, bottom: 0 } : { bottom: 0, height: h, left: past, right: 0 }), backgroundImage: `url("${url}")`, backgroundSize: `${W}px ${H}px`, backgroundPosition: vert ? `0 ${-past}px` : `${-past}px 100%` } : undefined}>
        {paper && show && <b style={{ fontSize: size(c.title, sheet[0], sheet[1], 25) }}><span>{c.title}</span></b>}
        {paper && marks.length > 0 && <span className="sgc-marks">{marks.map((m) => <Mark key={m} company={m} size={14} color={p.ink} />)}</span>}
      </button>
      <i className="sgc-edge" data-e="a" style={past > 0 ? { display: "none" } : undefined} /><i className="sgc-edge" data-e="b" />
    </div>
  )
}
