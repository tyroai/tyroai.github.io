import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DataState } from "@/cbot/components/DataState"
import { useCbotData } from "@/cbot/data/useCbotData"
import { COVERAGE_DOMAIN } from "@/cbot/domains"
import { DOMAIN_ICON } from "@/cbot/icons"
import { Card, IconTile, Status } from "@/cbot/ui"
import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"

const SOURCE_IDS = ["wasde", "cropProgress", "calendar", "exportSales", "exportInspections", "cot"]

// Canlı kaynağı olmayan sabit referans: "alındı" tarihi bir çekim değil, ilk kopyalama zamanıdır.
const STATIC_SOURCES = new Set(["calendar"])

function SourceName({ id }) {
  const { t } = useLocale()
  const domain = COVERAGE_DOMAIN[id]
  return (
    <div className="cbot-source">
      <IconTile icon={DOMAIN_ICON[domain]} domain={domain} size="sm" />
      <div>
        <p className="t-head">{t(`cbot.dashboard.src.${id}`)}</p>
        <p className="t-callout l2">{t(`cbot.dashboard.cadence.${id}`)}</p>
      </div>
    </div>
  )
}

function StatusCell({ id, entry }) {
  const { t } = useLocale()
  if (!entry) return <Status tone="none">{t("cbot.dashboard.status.none")}</Status>
  if (STATIC_SOURCES.has(id)) return <Status tone="static">{t("cbot.dashboard.status.static")}</Status>
  if (entry.status === "error") return <Status tone="error">{t("cbot.dashboard.status.error")}</Status>
  return <Status tone="ok">{t("cbot.dashboard.status.ok")}</Status>
}

/**
 * Altı veri setinin durumu. Üç tarih ayrı sütunlar: veri dönemi, resmî yayın günü, bizim alma
 * zamanımız. Hata ile "henüz veri yok" ayrı durumlar; hatalıda önceki veri gösterilmeye devam eder.
 */
export function SourceStatus() {
  const { t } = useLocale()
  const { status, data } = useCbotData("manifest")
  const rows = SOURCE_IDS.map((id) => ({ id, entry: data?.sources?.[id] ?? null }))

  return (
    <Card title={t("cbot.dashboard.sources")} subtitle={t("cbot.dashboard.note")} bare>
      {status !== "ready" ? (
        <DataState status={status} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("cbot.dashboard.col.source")}</TableHead>
              <TableHead>{t("cbot.dashboard.col.period")}</TableHead>
              <TableHead className="cbot-col-opt">{t("cbot.dashboard.col.released")}</TableHead>
              <TableHead>{t("cbot.dashboard.col.fetched")}</TableHead>
              <TableHead>{t("cbot.dashboard.col.status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(({ id, entry }) => (
              <TableRow key={id}>
                <TableCell>
                  <SourceName id={id} />
                </TableCell>
                <TableCell className="num">{entry?.period ? formatDate(entry.period) : "—"}</TableCell>
                <TableCell className="num cbot-col-opt">{entry?.releasedAt ? formatDate(entry.releasedAt) : "—"}</TableCell>
                <TableCell className="num">
                  {entry?.fetchedAt && !STATIC_SOURCES.has(id) ? formatDate(entry.fetchedAt) : "—"}
                </TableCell>
                <TableCell>
                  <StatusCell id={id} entry={entry} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  )
}
