import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import AiMagicIcon from "@hugeicons/core-free-icons/AiMagicIcon"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import Note01Icon from "@hugeicons/core-free-icons/Note01Icon"
import Sun03Icon from "@hugeicons/core-free-icons/Sun03Icon"
import TaskDone01Icon from "@hugeicons/core-free-icons/TaskDone01Icon"
import { useLocale } from "@/hooks/useLocale"
import { localDayKey } from "@/lib/todo"
import { NUDGE_TONE, useNudgeView } from "./hooks/useNudgeView"
import { Hint } from "./Hint"
import { SlotPicker } from "./SlotPicker"
import { clock, weekdayLong } from "./lib/planText"
import { markLeaveFormSent } from "@/lib/leaveForms"
import "./planAgenda.css"

const NUDGES = 3
const TASKS = 4
const NUDGE_ICON = {
  invite: Mail01Icon,
  conflict: Alert02Icon,
  leaveMeetings: Sun03Icon,
  leaveForm: TaskDone01Icon,
  autoReply: Sun03Icon,
  summary: Note01Icon,
}
const cap = (s, locale) => s.charAt(0).toLocaleUpperCase(locale) + s.slice(1)

/** Sade satır: simge · iki satır yazı · sonda yazı düğmesi · üstüne gelince kapat. */
function Row({ tone, icon, title, meta, onOpen, action, onDismiss, dismissLabel, drag }) {
  return (
    <li className={drag ? "pa-row pp-wait" : "pa-row"} data-tone={tone} {...(drag ?? null)}>
      <span className="pa-ico" aria-hidden="true">
        <HugeiconsIcon icon={icon} />
      </span>
      <button type="button" className="pa-main" onClick={onOpen}>
        <span className="pa-title">{title}</span>
        {meta && <span className="pa-meta">{meta}</span>}
      </button>
      {action}
      {onDismiss && (
        <button
          type="button"
          className="pa-x"
          data-no-drag=""
          onClick={onDismiss}
          aria-label={dismissLabel}
        >
          <HugeiconsIcon icon={Cancel01Icon} />
        </button>
      )}
    </li>
  )
}

const daysLate = (dueKey, todayKey) =>
  Math.round((new Date(`${todayKey}T00:00:00`) - new Date(`${dueKey}T00:00:00`)) / 864e5)

/**
 * "Senin için": hatırlatmalar ve yer bekleyen görevler tek listede. Her görev bir kez: TYRO saat
 * önerdiyse "Cuma 08:00 için öneri" (basınca saat seçici) ve Ekle, yoksa gecikme ve Yer bul. Görev
 * satırları sürüklenip bir güne bırakılır.
 */
export function PlanAgenda({ data, act, go, slot, drag, onOpen }) {
  const { t, locale } = useLocale()
  const view = useNudgeView({ act, go, onOpen })
  const [all, setAll] = useState(false)
  const dismissLabel = t("plan.agenda.dismiss")
  const dayName = (d) =>
    localDayKey(d) === data.todayKey ? t("plan.day.todayLong") : cap(weekdayLong(d, locale), locale)
  const bySuggest = new Map(data.suggestions.map((s) => [s.task.id, s]))
  // Önerisi olan görev önce (önerinin sırasıyla), sonra öteki bekleyenler.
  const tasks = [
    ...data.suggestions.map((s) => s.task),
    ...data.waiting.filter((x) => !bySuggest.has(x.id)),
  ]
  const nudges = data.nudges.map((n) => ({ kind: "nudge", id: n.id, n }))
  const taskItems = tasks.map((task) => ({
    kind: "task",
    id: task.id,
    task,
    s: bySuggest.get(task.id),
  }))
  const items = [...nudges, ...taskItems]
  if (!items.length) return null
  // İlk görünüm: en çok 3 hatırlatma ve 4 görev (görevler hatırlatmaların altında kaybolmasın).
  const shown = all ? items : [...nudges.slice(0, NUDGES), ...taskItems.slice(0, TASKS)]
  const openTask = (task) => onOpen({ kind: "task", id: task.id, title: task.title, task })
  return (
    <section className="pp-sec">
      <h3 className="pp-h">
        {t("plan.agenda.title")}
        <span className="pp-n">{items.length}</span>
      </h3>
      <ul className="pa" data-private="">
        {shown.map((it) => {
          if (it.kind === "nudge") {
            const v = view(it.n)
            return (
              <Row
                key={it.id}
                tone={NUDGE_TONE[it.n.kind]}
                icon={NUDGE_ICON[it.n.kind]}
                title={v.title}
                meta={v.body}
                onOpen={v.run}
                dismissLabel={v.done ?? dismissLabel}
                onDismiss={() => {
                  // İzin formunda "İlettim": form gönderilmiş sayılır (Kadran ve çan da susar).
                  if (it.n.kind === "leaveForm") markLeaveFormSent(it.n.leave.id)
                  act.dismiss(it.n.id)
                }}
                action={
                  <button type="button" className="pa-act" onClick={v.run}>
                    {v.label}
                  </button>
                }
              />
            )
          }
          const { task, s } = it
          const late = task.dueKey && task.dueKey < data.todayKey
          if (s) {
            const when = `${dayName(s.start)} ${clock(s.start, locale)}`
            return (
              <Row
                key={it.id}
                tone="suggest"
                icon={AiMagicIcon}
                title={task.title || "—"}
                drag={drag?.(task.id)}
                meta={
                  <SlotPicker
                    {...slot}
                    day={s.start}
                    minutes={Math.round((s.end - s.start) / 60_000)}
                    onPick={(start, end) => act.moveSuggestion(task, start, end)}
                  >
                    <span
                      role="button"
                      tabIndex={0}
                      className="pa-when"
                      data-no-drag=""
                      title={t("plan.suggest.other")}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {t("plan.agenda.suggestMeta", { when })}
                    </span>
                  </SlotPicker>
                }
                onOpen={() => openTask(task)}
                dismissLabel={t("plan.suggest.skip")}
                onDismiss={() => act.skipSuggestion(s)}
                action={
                  <button
                    type="button"
                    className="pa-act"
                    data-no-drag=""
                    disabled={act.busy === s.id}
                    onClick={() => act.addSuggestion(s)}
                  >
                    {t("plan.suggest.addShort")}
                  </button>
                }
              />
            )
          }
          return (
            <Row
              key={it.id}
              tone={late ? "late" : "plain"}
              icon={TaskDone01Icon}
              title={task.title || "—"}
              drag={drag?.(task.id)}
              meta={
                late
                  ? t("plan.waiting.late", { n: daysLate(task.dueKey, data.todayKey) })
                  : t("plan.waiting.undated")
              }
              onOpen={() => openTask(task)}
              action={
                <button
                  type="button"
                  className="pa-act"
                  data-no-drag=""
                  onClick={() => act.findSlot(task)}
                >
                  {t("plan.waiting.find")}
                </button>
              }
            />
          )
        })}
      </ul>
      {!all && items.length > shown.length && (
        <button type="button" className="pp-all" onClick={() => setAll(true)}>
          {t("plan.agenda.more", { n: items.length - shown.length })}
        </button>
      )}
      {drag && tasks.length > 0 && <Hint>{t("plan.waiting.drag")}</Hint>}
    </section>
  )
}
