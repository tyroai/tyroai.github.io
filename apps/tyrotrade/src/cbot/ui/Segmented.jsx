import { ToggleGroup } from "radix-ui"

export function Segmented({ value, onChange, options, size, label }) {
  const idx = Math.max(0, options.findIndex((o) => o.value === value))
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v)}
      className="cbot-seg"
      data-size={size}
      style={{ "--n": options.length, "--i": idx }}
      aria-label={label}
    >
      {options.map((o) => (
        <ToggleGroup.Item key={o.value} value={o.value} className="cbot-seg-item" title={o.title}>
          {o.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  )
}
