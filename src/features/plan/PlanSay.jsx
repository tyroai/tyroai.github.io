import { Fragment } from "react"
import { useLocale } from "@/hooks/useLocale"
import { SlotPicker } from "./SlotPicker"
import { clock, dayLong, loadText, weekdayLong } from "./lib/planText"

const cap = (s, locale) => s.charAt(0).toLocaleUpperCase(locale) + s.slice(1)

/**
 * `"Bugün {meetings} var."` → metin + yer tutucuların yerine verilen düğümler. Yer tutucudan hemen
 * sonra gelen noktalama onunla aynı satırda kalır (nokta tek başına alt satıra düşmesin).
 */
function rich(template, parts) {
  const pieces = template.split(/(\{\w+\})/)
  return pieces.map((piece, i) => {
    const name = /^\{(\w+)\}$/.exec(piece)?.[1]
    if (!name) {
      const afterMark = i > 0 && /^\{\w+\}$/.test(pieces[i - 1])
      return <Fragment key={i}>{afterMark ? piece.replace(/^[.,;:!?]/, "") : piece}</Fragment>
    }
    const punct = /^[.,;:!?]/.exec(pieces[i + 1] ?? "")?.[0] ?? ""
    return (
      <span key={i} className="pp-nb">
        {parts[name] ?? ""}
        {punct}
      </span>
    )
  })
}

/** Vurgulu, tıklanabilir ifade. */
function Mark({ onClick, children, ...rest }) {
  return (
    <button type="button" className="pp-mark" onClick={onClick} {...rest}>
      {children}
    </button>
  )
}

/**
 * Panelin giriş brifingi (şablon, üretim yok): bugünün toplantıları ve sıradaki, aralığın en yoğun
 * günü, seçili günün en uzun boşluğu, geciken görevler. Vurgulu ifadeler iş yapar: listeyi filtreler,
 * toplantıyı açar, güne gider, saat seçiciyi açar.
 */
export function PlanSay({ data, free, now, scope, slot, act, go, onOpen }) {
  const { t, locale } = useLocale()
  if (data.loading) return <p className="pp-say">{" "}</p>
  const today = data.allSections.find((s) => s.key === data.todayKey)
  const meetings = today?.rows.filter((r) => r.kind === "meeting") ?? []
  const next = meetings.find((r) => r.event.start > now)
  const busiest = data.week.busiest === -1 ? null : data.week.cells[data.week.busiest]
  const longest = [...free].sort((a, b) => b.minutes - a.minutes)[0]
  const late = data.stats.tasksLate
  const lines = []
  if (today) {
    lines.push(
      meetings.length
        ? rich(t("plan.say.today"), {
            meetings: (
              <Mark onClick={() => go.filter("meetings")}>
                {t("plan.say.meetings", { n: meetings.length })}
              </Mark>
            ),
          })
        : t("plan.say.noMeetings"),
    )
    if (next)
      lines.push(
        rich(t("plan.say.next"), {
          next: (
            <Mark onClick={() => onOpen(next)} title={next.title || undefined}>
              {clock(next.event.start, locale)} · {next.title || "—"}
            </Mark>
          ),
        }),
      )
  }
  if (busiest)
    lines.push(
      rich(t(scope === "month" ? "plan.say.busyMonth" : "plan.say.busy"), {
        day: (
          <Mark onClick={() => go.day(busiest.key)}>
            {scope === "month"
              ? dayLong(busiest.date, locale)
              : cap(weekdayLong(busiest.date, locale), locale)}
          </Mark>
        ),
        load: <strong>{loadText(t, busiest.load.minutes)}</strong>,
      }),
    )
  else if (!meetings.length) lines.push(t("plan.say.empty"))
  if (longest)
    lines.push(
      rich(t("plan.say.free"), {
        // Boşluk seçili günün: hangi gün olduğunu söyler, yoksa yoğun gün cümlesine bağlanır.
        day: data.isToday
          ? t("plan.day.todayLong")
          : scope === "month"
            ? dayLong(longest.start, locale)
            : cap(weekdayLong(longest.start, locale), locale),
        slot: (
          <SlotPicker {...slot} onPick={act.addFocus}>
            <Mark title={t("plan.stats.addFocus")}>
              {clock(longest.start, locale)}–{clock(longest.end, locale)}
            </Mark>
          </SlotPicker>
        ),
      }),
    )
  if (late)
    lines.push(
      rich(t("plan.say.late"), {
        late: (
          <Mark onClick={() => go.filter("tasks")}>{t("plan.say.lateCount", { n: late })}</Mark>
        ),
      }),
    )
  return (
    // Vurgular cümlenin içinde metin bağlantısı (satırı bozmadan 44 px olamaz): dokunma ölçüsünden muaf.
    <p className="pp-say" data-private="" data-ux-exempt="">
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 && " "}
          <span>{line}</span>
        </Fragment>
      ))}
    </p>
  )
}
