import { Fragment, useMemo } from "react"
import { InsightTerm } from "@/features/myspace/InsightTerm"
import { useLocale } from "@/hooks/useLocale"
import { getDateTimeFormat } from "@/lib/intl-cache"
import { plural } from "@/hooks/useBrief"

const OPTS_TIME = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }
const CATS = new Set(["zero", "one", "two", "few", "many", "other"])

function fill(template, slots) {
  const parts = String(template).split(/\{(\w+)\}/)
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>{i % 2 ? (slots[part] ?? `{${part}}`) : part}</Fragment>
      ))}
    </>
  )
}

export function useBriefLines(brief, meetingsTip, { card = "intro" } = {}) {
  const { t, locale } = useLocale()
  const rules = useMemo(() => new Intl.PluralRules(locale), [locale])
  const time = getDateTimeFormat(locale, OPTS_TIME)
  const intro = card === "intro"
  const phrase = (n) => {
    const cat = rules.select(n)
    return t(`myspace.q.meetings.${CATS.has(cat) ? cat : "other"}`, { n }).replace(
      /(\p{Nd}+) /u,
      "$1 ",
    )
  }
  const term = (list, title, children, tone = "from") => (
    <InsightTerm tone={tone} {...meetingsTip(list, title)}>
      {children}
    </InsightTerm>
  )
  const day = brief.dayName
  const next = brief.nextMeetings
  const nextTerm = () => term(next, t("widgets.intro.tip.next", { day }), phrase(next.length))
  const nextLine = () => fill(t("widgets.intro.s.next", { day }), { q: nextTerm() })
  const closing = brief.doneToday
    ? plural(t, "widgets.brief.evening", brief.doneToday)
    : t("widgets.brief.eveningNone")

  let headline
  if (brief.weekend)
    headline = next.length
      ? intro
        ? nextLine()
        : fill(t("widgets.brief.s.weekend", { day }), { q: nextTerm() })
      : t(intro ? "widgets.intro.calm" : "widgets.brief.weekendCalm", { day })
  else if (brief.part === "evening") headline = closing
  else if (brief.items.length)
    headline = intro
      ? plural(t, "widgets.intro.waiting", brief.items.length)
      : plural(t, `widgets.brief.waiting.${brief.part}`, brief.items.length)
  else headline = t("widgets.brief.clear")
  const shortHeadline =
    !intro && !brief.weekend && brief.part !== "evening" && brief.items.length
      ? plural(t, "widgets.intro.waiting", brief.items.length)
      : headline

  let meetingLine = null
  let shortMeetingLine = null
  if (brief.weekend) {
    if (next[0])
      meetingLine = fill(t("widgets.intro.s.first", { day }), {
        q: term([next[0]], t("widgets.intro.tip.first"), time.format(next[0].start), "via"),
      })
  } else if (brief.left.length) {
    const slots = {
      q: term(brief.left, t("myspace.tip.meetings.title"), phrase(brief.left.length)),
      time: term(
        [brief.left[0]],
        t("widgets.brief.tip.next"),
        time.format(brief.left[0].start),
        "via",
      ),
    }
    meetingLine = fill(t("widgets.intro.s.left"), slots)
    shortMeetingLine = fill(t("widgets.intro.s.leftShort"), slots)
  } else if (brief.part === "evening" && next.length) meetingLine = nextLine()
  else meetingLine = t("widgets.brief.noneLeft")

  return { headline, shortHeadline, meetingLine, shortMeetingLine: shortMeetingLine ?? meetingLine }
}
