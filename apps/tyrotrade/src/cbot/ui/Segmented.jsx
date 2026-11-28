import { ToggleGroup } from "radix-ui"

/**
 * macOS bölümlü kontrol: eşit genişlikte parçalar, seçili parçanın altında kayan beyaz parmak.
 * HIG: en çok 5–7 parça, nesne/isim etiketleri, metin ya da simge (ikisi karışmaz).
 * `options`: [{ value, label }].
 */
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
