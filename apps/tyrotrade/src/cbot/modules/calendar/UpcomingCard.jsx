import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { Card, CardFoot, EmptyState, Note, TermText } from "@/cbot/ui"
import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { SimpleTable } from "./SimpleTable"
import { HORIZON_DAYS } from "./upcoming"
import { countryName, upcomingColumns, upcomingRows } from "./worldTable"

const localIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

export function UpcomingCard({ events, country, cropName, source, today }) {
  const { t, locale } = useLocale()
  const columns = upcomingColumns(t)
  const rows = upcomingRows(events, t, locale)
  const scope = country === "all" ? t("cbot.calendar.world.all") : countryName(t, country)
  const title = t("cbot.calendar.next.title", { n: HORIZON_DAYS })
  return (
    <Card
      title={title}
      subtitle={t("cbot.calendar.next.subtitle", { crop: cropName, scope })}
      actions={
        <ExportPngButton
          kind="table"
          table={{ columns, rows }}
          title={`${title} · ${cropName} · ${scope}`}
          subtitle={t("cbot.calendar.next.basis")}
          source={source}
          name={`calendar next ${cropName} ${country}`}
        />
      }
      footer={
        <CardFoot
          meta={<p className="cbot-fresh t-callout l2">{t("cbot.calendar.next.meta", { date: formatDate(localIso(today)) })}</p>}
          more={[t("cbot.calendar.next.more.method", { n: HORIZON_DAYS })]}
        />
      }
    >
      <Note>
        <TermText>{t("cbot.calendar.next.note", { page: t("cbot.nav.cropMap") })}</TermText>
      </Note>
      {rows.length === 0 ? (
        <EmptyState icon={Calendar03Icon}>{t("cbot.calendar.next.empty", { n: HORIZON_DAYS })}</EmptyState>
      ) : (
        <SimpleTable columns={columns} rows={rows} />
      )}
    </Card>
  )
}
