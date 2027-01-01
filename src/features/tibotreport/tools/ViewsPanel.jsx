import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon"
import Delete02Icon from "@hugeicons/core-free-icons/Delete02Icon"
import PencilEdit02Icon from "@hugeicons/core-free-icons/PencilEdit02Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { Input } from "@/components/ui/input"
import { notify } from "@/lib/notify"
import { useReport } from "../ReportContext"
import { NAME_MAX, openView, removeView, renameView, saveView } from "../lib/views"
import { viewDetail, viewName } from "../lib/viewText"
import { useSavedViews } from "../useSavedViews"

const same = (a, b) => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase()

function NameForm({ start, label, submit, onSubmit, onCancel }) {
  const [name, setName] = useState(start)
  return (
    <form
      className="trp-view-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (name.trim()) onSubmit(name)
      }}
      onKeyDown={(e) => {
        // Esc yalnız adı değiştirmekten vazgeçer, pencereyi kapatmaz.
        if (e.key !== "Escape" || !onCancel) return
        e.stopPropagation()
        onCancel()
      }}
    >
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onFocus={(e) => e.target.select()}
        maxLength={NAME_MAX}
        aria-label={label}
        autoFocus={Boolean(onCancel)}
        className="trp-view-input"
      />
      <ActionButton type="submit" tone={onCancel ? "soft" : "prominent"} disabled={!name.trim()}>
        {submit(name)}
      </ActionButton>
    </form>
  )
}

/** Kaydın ne gösterdiği; adı zaten bunu söylüyorsa yazılmaz. */
function ViewDetail({ view }) {
  const { t, doc, words } = useReport()
  const text = viewDetail(doc, words, t, view.query)
  return text === view.name ? null : <span>{text}</span>
}

/** Şu anki görünümü adıyla kaydet; kayıtlıları aç, adını değiştir, sil. */
export function ViewsPanel({ query, filters, onDone }) {
  const { t, doc, words } = useReport()
  const { views, active } = useSavedViews()
  const [editing, setEditing] = useState(null)
  const label = t("tibotReport.views.name")
  const suggested = viewName(doc, words, t, query)
  const detail = viewDetail(doc, words, t, query)
  const people = filters.person.length + filters.agent.length > 0
  const remove = (view) => {
    const undo = removeView(view.id)
    notify.success(t("tibotReport.views.removed", { v: view.name }), {
      action: { label: t("tibotReport.views.undo"), onClick: undo },
    })
  }
  return (
    <div className="trp-views">
      {active ? (
        <p className="trp-view-now">
          <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} aria-hidden="true" />
          {t("tibotReport.views.on", { v: active.name })}
        </p>
      ) : (
        <div>
          {detail !== suggested && <p className="trp-view-what">{detail}</p>}
          <NameForm
            start={suggested}
            label={label}
            submit={(name) =>
              t(
                views.some((v) => same(v.name, name))
                  ? "tibotReport.views.replace"
                  : "tibotReport.views.save",
              )
            }
            onSubmit={(name) => {
              saveView(name, query)
              notify.success(t("tibotReport.views.saved", { v: name.trim() }))
              onDone()
            }}
          />
          {people && <p className="trp-view-note">{t("tibotReport.views.people")}</p>}
        </div>
      )}
      {views.length > 0 && (
        <ul>
          {views.map((view) => (
            <li key={view.id} data-on={view === active ? "" : undefined}>
              {editing === view.id ? (
                <NameForm
                  start={view.name}
                  label={label}
                  submit={() => t("tibotReport.views.save")}
                  onSubmit={(name) => {
                    renameView(view.id, name)
                    setEditing(null)
                  }}
                  onCancel={() => setEditing(null)}
                />
              ) : (
                <>
                  <button
                    type="button"
                    className="trp-view-open"
                    aria-pressed={view === active}
                    onClick={() => {
                      onDone()
                      openView(view.query)
                    }}
                  >
                    <b>{view.name}</b>
                    <ViewDetail view={view} />
                  </button>
                  <ActionButton
                    tone="plain"
                    size="inline"
                    iconOnly
                    aria-label={t("tibotReport.views.rename", { v: view.name })}
                    title={t("tibotReport.views.renameShort")}
                    onClick={() => setEditing(view.id)}
                  >
                    <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={1.8} aria-hidden="true" />
                  </ActionButton>
                  <ActionButton
                    tone="plain"
                    size="inline"
                    iconOnly
                    aria-label={t("tibotReport.views.remove", { v: view.name })}
                    title={t("tibotReport.views.removeShort")}
                    onClick={() => remove(view)}
                  >
                    <HugeiconsIcon icon={Delete02Icon} strokeWidth={1.8} aria-hidden="true" />
                  </ActionButton>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
