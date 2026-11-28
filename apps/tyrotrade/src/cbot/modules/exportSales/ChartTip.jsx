import { Tip } from "@/cbot/ui"
import { MISSING } from "./format"

/**
 * Recharts `content` köprüsü: seri satırlarını ortak `Tip`e verir. İki ihracat modülü de kullanır.
 * `order`: seri anahtarlarının gösterge sırası (Recharts özel içerikte sıralamaz).
 * Eksik değer tire olur; Recharts'ın boş satırı atmaması için `Tooltip` `filterNull={false}` verir.
 */
export function ChartTip({ active, payload, label, format, labelText = (v) => v, order }) {
  if (!active || !payload?.length) return null
  const sorted = order ? [...payload].sort((a, b) => order.indexOf(a.dataKey) - order.indexOf(b.dataKey)) : payload
  const rows = sorted.map((entry) => ({
    key: entry.dataKey,
    label: entry.name,
    value: entry.value == null ? MISSING : format(entry.value),
    color: entry.color ?? entry.fill,
  }))
  return <Tip title={labelText(label)} rows={rows} />
}
