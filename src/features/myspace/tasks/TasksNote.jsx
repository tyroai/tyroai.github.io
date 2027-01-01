import { ErrorCause } from "@/components/common/ErrorCause"
import { useLocale } from "@/hooks/useLocale"
import { causeText, withCause } from "@/lib/causeText"

export function TasksNote({ focus, todo, blocked }) {
  const { t } = useLocale()
  const partial = !blocked && focus.skipped > 0
  if (todo && !partial) return null
  return (
    <div className="tasks-note" data-alone={blocked || undefined}>
      {partial && (
        <p
          className="tasks-note-warn"
          title={withCause("", causeText(t, focus.detail)) || undefined}
        >
          {t("myspace.todo.partial", { n: focus.skipped })}
        </p>
      )}
      {!todo && (
        <>
          <div className="tasks-note-row">
            <p>{t("myspace.tasks.local")}</p>
            {focus.canConnect && (
              <button type="button" onClick={focus.connect} className="tasks-note-link">
                {t("myspace.todo.connect")}
              </button>
            )}
          </div>
          {focus.canConnect && <ErrorCause detail={focus.connectDetail} className="mt-1" />}
        </>
      )}
    </div>
  )
}
