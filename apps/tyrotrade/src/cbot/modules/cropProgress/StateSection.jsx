import { ExportPngButton } from "@/cbot/components/ExportPngButton"
import { Card, Note } from "@/cbot/ui"
import { formatDate } from "@/freight/lib/format"
import { SOURCE_NAME } from "./cropData"
import { DataTable } from "./DataTable"
import { stateNotes } from "./notes"
import { pngSource, pngTable, stateTable } from "./tables"

export function StateSection({ table, released, selected, fmt, pngTitle, pngName, active, onActive }) {
  const { t } = fmt
  const built = table ? stateTable(table, fmt) : null
  const subtitle = table ? t("cbot.cropProgress.states.subtitle", { week: fmt.week(table.period, released) }) : undefined
  const notes = table ? stateNotes(table, selected.stage === "condition", t) : []
  const png = built ? (
    <ExportPngButton
      kind="table"
      table={pngTable(built)}
      title={pngTitle}
      subtitle={subtitle}
      source={pngSource(built, SOURCE_NAME, t)}
      name={pngName}
    />
  ) : null
  return (
    <Card title={t("cbot.cropProgress.states.title")} subtitle={subtitle} actions={png}>
      {built ? (
        <div className="cbot-crop-stack">
          <DataTable table={built} active={active} onActive={onActive} />
          {notes.length ? (
            <div className="cbot-crop-notes t-callout">
              {notes.map((note) => (
                <p key={note}>{note}</p>
              ))}
            </div>
          ) : null}
        </div>
      ) : (
        <Note>{t("cbot.cropProgress.states.offSeason", { date: formatDate(selected.last.period) })}</Note>
      )}
    </Card>
  )
}
