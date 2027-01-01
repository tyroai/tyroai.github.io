import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DataState } from "@/cbot/components/DataState"
import { NextCell, PeriodCell, RemainingCell, StateChip, UpdatedCell } from "@/cbot/components/dataStatus/cells"
import { useDataStatus } from "@/cbot/components/dataStatus/useDataStatus"
import { COVERAGE_DOMAIN } from "@/cbot/domains"
import { DOMAIN_ICON } from "@/cbot/icons"
import { Card, IconTile } from "@/cbot/ui"
import { useLocale } from "@/hooks/useLocale"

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

export function SourceStatus() {
  const { t } = useLocale()
  const { status, rows } = useDataStatus()

  return (
    <Card title={t("cbot.dashboard.sources")} subtitle={t("cbot.dashboard.note")} bare>
      {rows.length === 0 ? (
        <DataState status={status} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("cbot.ds.col.source")}</TableHead>
              <TableHead>{t("cbot.ds.col.period")}</TableHead>
              <TableHead className="cbot-col-opt">{t("cbot.ds.col.updated")}</TableHead>
              <TableHead>{t("cbot.ds.col.next")}</TableHead>
              <TableHead className="cbot-col-opt">{t("cbot.ds.col.remaining")}</TableHead>
              <TableHead>{t("cbot.ds.col.status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <SourceName id={row.id} />
                </TableCell>
                <TableCell>
                  <PeriodCell row={row} />
                </TableCell>
                <TableCell className="cbot-col-opt">
                  <UpdatedCell row={row} />
                </TableCell>
                <TableCell>
                  <NextCell row={row} />
                </TableCell>
                <TableCell className="cbot-col-opt">
                  <RemainingCell row={row} />
                </TableCell>
                <TableCell>
                  <StateChip row={row} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  )
}
