import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useFmt } from "./useFmt"

/** Aşama (buğdayda ürün · aşama) seçici; boyu `skin.css`ten gelir. `Field` içinde kullanılır. */
export function SeriesSelect({ items, value, onChange, withCrop, label }) {
  const { series } = useFmt()
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((s) => (
          <SelectItem key={s.key} value={s.key}>
            {series(s, withCrop)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
