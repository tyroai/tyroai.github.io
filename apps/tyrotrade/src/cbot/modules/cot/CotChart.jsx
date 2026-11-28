import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { ChartBox, Legend, Tip } from "@/cbot/ui"
import { useCompact } from "@/components/chat/chartTokens"
import { formatDate } from "@/freight/lib/format"
import { useCotFormat } from "./useCotFormat"

// Eksen çizgisi ve işareti yok; ızgara, eksen yazısı ve ipucu imleci ortak grafik kabuğundan (charts.css) gelir.
const AXIS = { tickLine: false, axisLine: false }

// Birim eksenin kendisinde durur: PNG'ye de girer, grafik tek başına okunur.
const UNIT_LABEL = { fill: "var(--l-2)", fontSize: "0.6875rem", textAnchor: "middle" }

function CotTip({ active, payload, label, format, names }) {
  if (!active || !payload?.length) return null
  const rows = payload
    .filter((entry) => entry.value !== null && entry.value !== undefined)
    .map((entry) => ({ key: entry.dataKey, label: names[entry.dataKey], value: format(entry.value), color: entry.color }))
  return <Tip title={formatDate(label)} rows={rows} />
}

/**
 * Dört katılımcı grubunun net pozisyonu zaman içinde; eksik hafta çizgiyi böler, 0 çizilmez.
 * `legend` ekranda gösterge, çizgi rengi ve PNG anahtarı olarak tek diziden gelir (`chartKey`);
 * `label` grafiğin erişilebilir adı, `summary` ekran okuyucu için metin özeti.
 */
export function CotChart({ rows, unit, holderRef, legend, label, summary }) {
  const fmt = useCompact(unit)
  const dates = useCotFormat()
  const names = Object.fromEntries(legend.map((item) => [item.id, item.label]))

  return (
    <>
      <Legend items={legend.map((item) => ({ label: item.label, term: item.term, color: `var(${item.cssVar})`, kind: "line" }))} />
      <ChartBox holderRef={holderRef}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: 2 }} aria-label={label} desc={summary}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="date" tickFormatter={dates.monthYear} minTickGap={32} {...AXIS} />
            <YAxis
              tickFormatter={fmt.tick}
              width={64}
              label={{ value: unit, angle: -90, position: "insideLeft", style: UNIT_LABEL }}
              {...AXIS}
            />
            <Tooltip content={<CotTip format={fmt.full} names={names} />} />
            <ReferenceLine y={0} strokeDasharray="4 4" />
            {legend.map((item, i) => (
              <Line
                key={item.id}
                type="linear"
                dataKey={item.id}
                name={item.label}
                stroke={`var(${item.cssVar})`}
                strokeWidth={i === 0 ? 2.5 : 1.5}
                dot={false}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </ChartBox>
    </>
  )
}
