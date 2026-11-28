import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Tip } from "@/cbot/ui"
import { formatDate, formatDateShort } from "@/freight/lib/format"
import { LINE_COLORS } from "./lineTokens"

// Izgara rengi, eksen yazısı ve imleç `ui/charts.css`ten gelir; burada yalnız eksen kenarları kapatılır.
const AXIS = { tickLine: false, axisLine: false }

// İpucu satırları göstergeyle aynı sırada okunur; Recharts satır sırasını garanti etmez.
const ORDER = ["thisYear", "lastYear", "average"]

function SeasonTip({ active, payload, fmt }) {
  if (!active || !payload?.length) return null
  const rows = [...payload]
    .sort((a, b) => ORDER.indexOf(a.dataKey) - ORDER.indexOf(b.dataKey))
    .map((e) => ({ key: e.dataKey, label: e.name, value: fmt.pct(e.value), color: e.color }))
  return <Tip title={fmt.t("cbot.cropProgress.tip.week", { date: formatDate(payload[0].payload.period) })} rows={rows} />
}

/**
 * Bu yıl (en kalın, ilk seri) · geçen yıl (ikinci seri) · 5 yıl ortalaması (nötr, noktalı), hafta hizalı.
 * Eksik hafta çizgiyi böler (birleştirilmez). `label` grafiğin erişilebilir adıdır.
 */
export function SeasonChart({ rows, names, fmt, label }) {
  const data = rows.map((r) => ({ ...r, label: formatDateShort(r.period) }))
  return (
    <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 288 }}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 2 }} aria-label={label}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" minTickGap={18} {...AXIS} />
        <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={fmt.pct} width={44} {...AXIS} />
        <Tooltip content={<SeasonTip fmt={fmt} />} />
        <Line
          dataKey="average"
          name={names.average}
          stroke={LINE_COLORS[2]}
          strokeWidth={2}
          strokeDasharray="1 6"
          strokeLinecap="round"
          dot={false}
          activeDot={{ r: 3.5 }}
          isAnimationActive={false}
        />
        <Line dataKey="lastYear" name={names.lastYear} stroke={LINE_COLORS[1]} strokeWidth={2} dot={false} activeDot={{ r: 3.5 }} isAnimationActive={false} />
        <Line dataKey="thisYear" name={names.thisYear} stroke={LINE_COLORS[0]} strokeWidth={3} dot={false} activeDot={{ r: 4.5 }} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  )
}
