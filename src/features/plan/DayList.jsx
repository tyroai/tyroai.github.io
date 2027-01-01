import { HugeiconsIcon } from "@hugeicons/react"
import AiMagicIcon from "@hugeicons/core-free-icons/AiMagicIcon"
import Award01Icon from "@hugeicons/core-free-icons/Award01Icon"
import BirthdayCakeIcon from "@hugeicons/core-free-icons/BirthdayCakeIcon"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"
import Flag02Icon from "@hugeicons/core-free-icons/Flag02Icon"
import Sun03Icon from "@hugeicons/core-free-icons/Sun03Icon"
import Target02Icon from "@hugeicons/core-free-icons/Target02Icon"
import Video01Icon from "@hugeicons/core-free-icons/Video01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { actionButtonClass } from "@/components/common/actionButtonClass"
import { requestControl } from "@/components/layout/control/controlIntent"
import { useLocale } from "@/hooks/useLocale"
import { joinInTeams } from "@/lib/teamsJoin"
import { LeaveRow } from "./PlanLeave"
import { PlanPeople } from "./PlanPeople"
import { SlotPicker } from "./SlotPicker"
import { celebrationText } from "./lib/celebrationText"
import { searchSections } from "./lib/planSearch"
import { clock, dayLong, monthShort, weekdayLong } from "./lib/planText"

const minutesOf = (a, b) => Math.round((b - a) / 60_000)

/** Satırın tıklanan gövdesi: simge kutusu + iki satır yazı; ayrıntıyı açar. */
function Open({ icon, title, meta, kind, onOpen, label }) {
  return (
    <button type="button" className="pl-open" onClick={onOpen} aria-label={label}>
      <span className="pl-ico" aria-hidden="true">
        <HugeiconsIcon icon={icon} />
      </span>
      <span className="pl-text">
        {kind && <span className="pl-kind">{kind}</span>}
        <span className="pl-title">{title || "—"}</span>
        {meta && <span className="pl-meta">{meta}</span>}
      </span>
    </button>
  )
}

function MeetingRow({ item, act, prep, onOpen }) {
  const { t, locale } = useLocale()
  const e = item.event
  const focus = item.kind === "focus"
  const meta = [
    t(focus ? "plan.item.focus" : "plan.item.meeting"),
    e.isOnlineMeeting ? "Teams" : e.location || null,
    t("plan.item.minutes", { n: minutesOf(e.start, e.end) }),
    !focus && e.attendees?.length ? t("plan.item.people", { n: e.attendees.length }) : null,
  ].filter(Boolean)
  const time = `${clock(e.start, locale)}–${clock(e.end, locale)}`
  return (
    <li className="pl-row" data-kind={item.kind}>
      <span className="pl-time">{clock(e.start, locale)}</span>
      <div className="pl-card" data-private="">
        <Open
          icon={focus ? Target02Icon : e.isOnlineMeeting ? Video01Icon : Calendar03Icon}
          title={item.title}
          meta={meta.join(" · ")}
          onOpen={() => onOpen(item)}
          label={t("plan.detail.open", { title: item.title })}
        />
        {!focus && e.joinUrl && (
          <a
            href={e.joinUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(ev) => joinInTeams(ev, e.joinUrl, t)}
            className={actionButtonClass({ tone: "prominent", size: "inline" })}
          >
            {t("plan.item.join")}
          </a>
        )}
        {!focus && <PlanPeople event={e} onMore={() => onOpen(item)} />}
        {prep && (
          <p className="pl-note">
            <span>
              <strong>{t("plan.note.lead")}</strong> {t("plan.note.body")}
            </span>
            <ActionButton
              size="inline"
              onClick={() => act.ask(t("plan.ask.prep", { title: item.title, time }))}
            >
              {t("plan.note.open")}
            </ActionButton>
          </p>
        )}
      </div>
    </li>
  )
}

function AllDayRow({ item, onOpen, onHolidays }) {
  const { t } = useLocale()
  if (item.holiday)
    return (
      <li className="pl-row" data-kind="holiday">
        <span className="pl-time pl-time-soft">{t("plan.item.allDay")}</span>
        <div className="pl-card">
          <div className="pl-open">
            <span className="pl-ico" aria-hidden="true">
              <HugeiconsIcon icon={Flag02Icon} />
            </span>
            <span className="pl-text">
              <span className="pl-title">{t(`widgets.holiday.name.${item.holiday.key}`)}</span>
              <span className="pl-meta">
                {t(item.holiday.eve ? "plan.item.eve" : "plan.item.holiday")}
              </span>
            </span>
          </div>
          <ActionButton size="inline" onClick={() => onHolidays(item.event.start.getFullYear())}>
            {t("plan.holidays.see")}
          </ActionButton>
        </div>
      </li>
    )
  const leave = item.event.showAs === "oof"
  return (
    <li className="pl-row" data-kind={leave ? "leave" : "allDay"}>
      <span className="pl-time pl-time-soft">{t("plan.item.allDay")}</span>
      <div className="pl-card" data-private="">
        <Open
          icon={leave ? Sun03Icon : Calendar03Icon}
          title={leave ? t("plan.item.leave") : item.title}
          meta={leave ? [item.title, t("plan.item.leaveSub")].filter(Boolean).join(" · ") : null}
          onOpen={() => onOpen(item)}
          label={t("plan.detail.open", { title: item.title })}
        />
        {leave && (
          <ActionButton size="inline" onClick={() => requestControl("open")}>
            {t("plan.item.oof")}
          </ActionButton>
        )}
      </div>
    </li>
  )
}

/** Ekip arkadaşının izni ya da kutlaması: tıklanmaz, yalnız bilgi. */
function PeopleRow({ item }) {
  const { t } = useLocale()
  const p = item.person
  const cake = p.icon === "cake"
  // Kutlama: doğum günü mü iş yıl dönümü mü, kaçıncı yıl; ekip izni Takvim'in kuyruğuyla.
  const cele = item.kind === "celebration" ? celebrationText(item, t) : null
  const title = cele ? cele.title : item.title
  const meta = cele ? [cele.what] : [t(`plan.legend.${item.kind}`), p.tail]
  return (
    <li className="pl-row" data-kind={item.kind}>
      <span className="pl-time pl-time-soft">{t("plan.item.allDay")}</span>
      <div className="pl-card">
        <div className="pl-open">
          <span className="pl-ico" aria-hidden="true">
            <HugeiconsIcon
              icon={
                item.kind === "teamLeave" ? UserGroupIcon : cake ? BirthdayCakeIcon : Award01Icon
              }
            />
          </span>
          <span className="pl-text">
            <span className="pl-title">{title}</span>
            <span className="pl-meta">{meta.filter(Boolean).join(" · ")}</span>
          </span>
        </div>
      </div>
    </li>
  )
}

function TaskRow({ item, act, onOpen, late }) {
  const { t } = useLocale()
  const meta = [
    t("plan.item.task"),
    "To Do",
    late ? t("plan.item.lateDays", { n: late }) : t("plan.item.dueToday"),
    item.task.importance === "high" ? t("plan.item.important") : null,
  ].filter(Boolean)
  return (
    <li className="pl-row" data-kind="task">
      <span className="pl-time" aria-hidden="true" />
      <div className="pl-card" data-private="">
        <button
          type="button"
          className="pl-check"
          aria-label={`${t("plan.item.done")}: ${item.title}`}
          onClick={() => act.complete(item.task.id)}
        />
        <button
          type="button"
          className="pl-open"
          onClick={() => onOpen(item)}
          aria-label={t("plan.detail.open", { title: item.title })}
        >
          <span className="pl-text">
            <span className="pl-title">{item.title || "—"}</span>
            <span className="pl-meta">{meta.join(" · ")}</span>
          </span>
        </button>
      </div>
    </li>
  )
}

function SuggestRow({ item, act, slot, onOpen, todayKey }) {
  const { t, locale } = useLocale()
  const s = item.suggestion
  const due = s.task.dueKey
  const why = !due
    ? t("plan.suggest.why")
    : due < todayKey
      ? t("plan.suggest.whyLate")
      : due === todayKey
        ? t("plan.suggest.whyDueToday")
        : t("plan.suggest.whyDue", { day: dayLong(new Date(`${due}T00:00:00`), locale) })
  return (
    <li className="pl-row" data-kind="suggest">
      <span className="pl-time pl-time-accent">{clock(s.start, locale)}</span>
      <div className="pl-card" data-private="">
        <Open
          icon={AiMagicIcon}
          kind={t("plan.suggest.kind", { n: minutesOf(s.start, s.end) })}
          title={item.title}
          meta={why}
          onOpen={() => onOpen({ kind: "task", id: s.task.id, title: s.task.title, task: s.task })}
          label={t("plan.detail.open", { title: item.title })}
        />
        <div className="pl-acts">
          <ActionButton
            tone="prominent"
            size="inline"
            aria-busy={act.busy === s.id || undefined}
            disabled={act.busy === s.id}
            onClick={() => act.addSuggestion(s)}
          >
            {t("plan.suggest.add")}
          </ActionButton>
          <SlotPicker
            {...slot}
            day={s.start}
            minutes={minutesOf(s.start, s.end)}
            onPick={(start, end) => act.moveSuggestion(s.task, start, end)}
          >
            <ActionButton size="inline">{t("plan.suggest.other")}</ActionButton>
          </SlotPicker>
          <ActionButton tone="plain" size="inline" onClick={() => act.skipSuggestion(s)}>
            {t("plan.suggest.skip")}
          </ActionButton>
        </div>
      </div>
    </li>
  )
}

const SHOWS = {
  all: () => true,
  meetings: (r) => r.kind === "meeting" || r.kind === "focus" || r.kind === "allDay",
  tasks: (r) => r.kind === "task",
  suggestions: (r) => r.kind === "suggest",
}

function countText(t, rows) {
  const n = (k) => rows.filter((r) => r.kind === k).length
  const parts = [t("plan.list.count", { meetings: n("meeting"), tasks: n("task") })]
  if (n("suggest")) parts.push(`${n("suggest")} ${t("plan.legend.suggest").toLocaleLowerCase()}`)
  return parts.join(" · ")
}

/** Liste: seçili günden haftanın sonuna, gün gün; boş gün (ilk gün dışında) çizilmez. */
export function DayList({ data, filter, query, act, failed, now, slot, onOpen, onHolidays }) {
  const { t, locale } = useLocale()
  // Hazırlık notu şeridi: bugünün sıradaki (henüz başlamamış) çok katılımcılı toplantısında.
  const prepId =
    data.allSections
      .find((s) => s.key === data.todayKey)
      ?.rows.find(
        (r) => r.kind === "meeting" && r.event.start > now && (r.event.attendees?.length ?? 0) >= 2,
      )?.id ?? null
  if (data.loading)
    return (
      <div className="pl-skel" aria-hidden="true">
        <span className="ms-skeleton" />
        <span className="ms-skeleton" />
        <span className="ms-skeleton" />
      </div>
    )
  if (failed)
    return (
      <div className="pl-empty">
        <p className="pl-empty-title">{t("plan.list.error")}</p>
        <ActionButton size="inline" onClick={data.refresh}>
          {t("plan.list.retry")}
        </ActionButton>
      </div>
    )
  // Görevler filtresinde günü geçmiş görevler en üstte kendi bölümünde (brifingin "gecikmiş
  // görev" vurgusu buraya getirir; gün bölümlerinde yer almazlar).
  const late =
    filter === "tasks"
      ? data.waiting
          .filter((x) => x.dueKey && x.dueKey < data.todayKey)
          .map((x) => ({ kind: "task", id: x.id, title: x.title, task: x }))
      : []
  const lateDays = (dueKey) =>
    Math.round((new Date(`${data.todayKey}T00:00:00`) - new Date(`${dueKey}T00:00:00`)) / 864e5)
  // Arama: görünen aralığın tamamında (seçili günden önceki günler dahil), eşleşmeyen gün düşer.
  const searching = Boolean(query?.trim())
  const sections = searching
    ? searchSections(data.allSections, query)
        .map((s) => ({ ...s, shown: s.rows.filter(SHOWS[filter]) }))
        .filter((s) => s.shown.length > 0)
    : [
        ...(late.length ? [{ key: "late", late: true, rows: late, shown: late }] : []),
        ...data.sections
          .map((s) => ({ ...s, shown: s.rows.filter(SHOWS[filter]) }))
          .filter((s, i) => i === 0 || s.shown.length > 0),
      ]
  if (searching && sections.length === 0)
    return (
      <div className="pl-empty" role="status">
        <p className="pl-empty-title">{t("plan.search.empty")}</p>
        <p className="pl-empty-body">{t("plan.search.emptySub")}</p>
      </div>
    )
  const tomorrow = new Date(data.todayKey + "T00:00:00")
  tomorrow.setDate(tomorrow.getDate() + 1)
  const prefix = (s) =>
    s.key === data.todayKey
      ? t("plan.day.todayLong")
      : s.date.getTime() === tomorrow.getTime()
        ? t("plan.day.tomorrow")
        : ""
  return sections.map((s) => (
    <section
      key={s.key}
      className="pl-list"
      aria-labelledby={`pl-list-${s.key}`}
      data-plan-drop={s.late ? undefined : s.key}
    >
      <div className="pl-list-head" data-today={s.key === data.todayKey ? "" : undefined}>
        {s.late ? (
          <span className="pl-date" data-late="" aria-hidden="true">
            <span className="pl-date-n">!</span>
          </span>
        ) : (
          <span className="pl-date" aria-hidden="true">
            <span className="pl-date-n">{s.date.getDate()}</span>
            <span className="pl-date-m">{monthShort(s.date, locale)}</span>
          </span>
        )}
        <h2 id={`pl-list-${s.key}`} className="pl-list-name">
          <span className="pl-list-title">
            {s.late ? t("plan.list.late") : prefix(s) || weekdayLong(s.date, locale)}
          </span>
          {!s.late && <span className="pl-list-sub">{dayLong(s.date, locale)}</span>}
        </h2>
        {/* Sayı görünenleri sayar: filtreli günde başlık ile boş mesajı çelişmesin. */}
        {s.shown.length > 0 && <span className="pl-list-count">{countText(t, s.shown)}</span>}
      </div>
      {s.shown.length === 0 ? (
        <div className="pl-empty">
          <HugeiconsIcon icon={Calendar03Icon} className="pl-empty-ico" aria-hidden="true" />
          {filter === "all" || s.rows.length === 0 ? (
            <>
              <p className="pl-empty-title">{t("plan.list.empty.title")}</p>
              <p className="pl-empty-body">{t("plan.list.empty.body")}</p>
            </>
          ) : (
            <p className="pl-empty-title">{t(`plan.list.empty.${filter}`)}</p>
          )}
        </div>
      ) : (
        <ol className="pl-rows">
          {s.shown.map((item) =>
            item.kind === "task" ? (
              <TaskRow
                key={`t-${item.id}`}
                item={item}
                act={act}
                onOpen={onOpen}
                late={s.late ? lateDays(item.task.dueKey) : 0}
              />
            ) : item.kind === "suggest" ? (
              <SuggestRow
                key={`s-${item.id}`}
                item={item}
                act={act}
                slot={slot}
                onOpen={onOpen}
                todayKey={data.todayKey}
              />
            ) : item.kind === "teamLeave" || item.kind === "celebration" ? (
              <PeopleRow key={`p-${item.id}`} item={item} />
            ) : item.kind === "myLeave" ? (
              <LeaveRow key={`l-${item.id}`} item={item} onOpen={onOpen} />
            ) : item.kind === "allDay" ? (
              <AllDayRow key={`a-${item.id}`} item={item} onOpen={onOpen} onHolidays={onHolidays} />
            ) : (
              <MeetingRow
                key={`e-${item.id}`}
                item={item}
                act={act}
                prep={item.id === prepId}
                onOpen={onOpen}
              />
            ),
          )}
        </ol>
      )}
    </section>
  ))
}
