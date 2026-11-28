const clamp = (v) => Math.max(0, Math.min(100, v))

/** Tik ölçer (0–100): dolu tikler alan renginde bir rampa. Ekran okuyucuya `meter` olarak okunur. */
export function Meter({ value, n = 36, label, valueText }) {
  const pct = clamp(Number(value) || 0)
  const on = Math.round((pct / 100) * n)
  return (
    <div
      className="cbot-meter"
      style={{ "--n": n }}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-valuetext={valueText}
      aria-label={label}
    >
      {Array.from({ length: n }, (_, i) => (
        <i key={i} data-on={i < on ? "" : undefined} style={{ "--k": on > 1 ? i / (on - 1) : 0 }} />
      ))}
    </div>
  )
}
