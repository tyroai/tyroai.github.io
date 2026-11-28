import { useId, useState } from "react"
import { nearestIndex } from "@/cbot/lib/spark"

const W = 120
const H = 36

/**
 * Çizgi + alan (en son nokta işaretli). Dizi en az iki değer ister; boş değer atlanır.
 * `info` = { labels, texts, note }: her noktanın dönemi ve biçimli değeri (aynı sıra) ile çizginin altındaki
 * açıklama. Verilirse imleç ya da ok tuşları çizgide gezer: nokta ve "dönem · değer" ipucu çıkar.
 */
export function Spark({ data, label, info }) {
  const id = useId().replace(/:/g, "")
  const [hover, setHover] = useState(null)
  const rows = (data ?? []).map((v, i) => ({ v, i })).filter((p) => Number.isFinite(p.v))
  if (rows.length < 2) return null
  const pts = rows.map((p) => p.v)
  const min = Math.min(...pts)
  const max = Math.max(...pts)
  const span = max - min || 1
  const x = (i) => (i / (pts.length - 1)) * W
  const y = (v) => H - 3 - ((v - min) / span) * (H - 8)
  const line = pts.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ")
  const area = `${line} L${W} ${H} L0 ${H} Z`
  const last = pts[pts.length - 1]
  const at = (k) => ({ left: `${(x(k) / W) * 100}%`, top: `${(y(pts[k]) / H) * 100}%` })
  const interactive = Boolean(info?.labels?.length)
  const point = hover === null ? null : { k: hover, label: info?.labels?.[rows[hover].i], text: info?.texts?.[rows[hover].i] }
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    setHover(nearestIndex((e.clientX - r.left) / (r.width || 1), pts.length))
  }
  const key = (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault()
      const step = e.key === "ArrowRight" ? 1 : -1
      setHover((h) => nearestIndex(((h ?? pts.length - 1) + step) / (pts.length - 1), pts.length))
    } else if (e.key === "Escape") setHover(null)
  }
  return (
    <div className="cbot-spark-wrap">
      <div
        className="cbot-spark"
        role="img"
        aria-label={info?.note ? `${label}. ${info.note}` : label}
        style={{ position: "relative" }}
        data-live={interactive || undefined}
        tabIndex={interactive ? 0 : undefined}
        onPointerMove={interactive ? move : undefined}
        onPointerDown={interactive ? move : undefined}
        onPointerLeave={interactive ? () => setHover(null) : undefined}
        onBlur={interactive ? () => setHover(null) : undefined}
        onKeyDown={interactive ? key : undefined}
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true">
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="var(--hue)" stopOpacity="0.28" />
              <stop offset="1" stopColor="var(--hue)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#${id})`} stroke="none" />
          <path className="line" d={line} />
        </svg>
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            left: "100%",
            top: `${(y(last) / H) * 100}%`,
            width: "0.5rem",
            height: "0.5rem",
            marginLeft: "-0.25rem",
            marginTop: "-0.25rem",
            borderRadius: "62rem",
            background: "var(--c-surface)",
            boxShadow: "0 0 0 1.75px var(--hue)",
          }}
        />
        {point ? (
          <>
            <span className="cbot-spark-dot" aria-hidden="true" style={at(point.k)} />
            <span className="cbot-spark-tip" role="status" data-edge={point.k === 0 ? "start" : point.k === pts.length - 1 ? "end" : undefined} style={{ left: at(point.k).left }}>
              {point.label ? <span>{point.label}</span> : null}
              <b>{point.text ?? pts[point.k]}</b>
            </span>
          </>
        ) : null}
      </div>
      {info?.note ? <p className="cbot-spark-note">{info.note}</p> : null}
    </div>
  )
}
