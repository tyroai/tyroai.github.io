import { useId } from "react"


const STOPS = {
  a: [
    [null, 0.48],
    [0.4, 0.25],
    [0.76, 0.08],
    [1, 0],
  ],
  b: [
    [null, 0.5],
    [0.4, 0.3],
    [0.76, 0.12],
    [1, 0],
  ],
  c: [
    [null, 0.48],
    [0.45, 0.3],
    [0.8, 0.09],
    [1, 0],
  ],
}

const ELLIPSES = [
  { key: "a", cx: 207, cy: 203, rx: 207, ry: 201 },
  { key: "b", cx: 229, cy: 226, rx: 208, ry: 203 },
  { key: "c", cx: 221, cy: 227, rx: 216, ry: 167 },
]

export function MascotMesh({ colors, intensity = 1, spread = 1, className, style }) {
  const raw = useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const id = (key) => `tyromesh-${raw}-${key}`
  const [a, b, c] = colors
  const ink = { a, b, c }

  return (
    <svg
      viewBox="0 0 440 470"
      aria-hidden="true"
      className={className}
      style={{ display: "block", width: "100%", height: "auto", overflow: "visible", ...style }}
    >
      <defs>
        {Object.entries(STOPS).map(([key, stops]) => (
          <radialGradient key={key} id={id(key)}>
            {stops.map(([offset, opacity], i) => (
              <stop
                key={i}
                {...(offset === null ? {} : { offset })}
                stopColor={ink[key]}
                stopOpacity={Math.min(1, opacity * intensity)}
              />
            ))}
          </radialGradient>
        ))}
      </defs>
      {ELLIPSES.map((e) => (
        <ellipse
          key={e.key}
          cx={e.cx}
          cy={e.cy}
          rx={e.rx * spread}
          ry={e.ry * spread}
          fill={`url(#${id(e.key)})`}
        />
      ))}
    </svg>
  )
}
