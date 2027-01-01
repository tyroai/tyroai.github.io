import { useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { useLeaveForms } from "@/hooks/useLeaveForms"
import { useLocale } from "@/hooks/useLocale"
import { getDateTimeFormat, pluralKey } from "@/lib/intl-cache"
import { hhmm } from "../lib/dayModel"
import { noteItems } from "../lib/ozetFacts"
import { useApprovalNotes } from "./useApprovalNotes"
import { useBriefNotes } from "./useBriefNotes"
import { useMeetingRecaps } from "./useMeetingRecaps"
import { useMoreNotes } from "./useMoreNotes"

const FORM_DAY = { day: "numeric", month: "short" }

export function useKadranNotes({ model, ctx, env, actions, overdue, eventOf }) {
  const { t, locale } = useLocale()
  const forms = useLeaveForms()
  const navigate = useNavigate()
  const more = useMoreNotes({
    model,
    real: ctx.real,
    nowMs: env?.now ?? 0,
    env,
    leaves: forms.leaves,
    actions,
    navigate,
  })
  const briefNotes = useBriefNotes(env)
  const approvalNotes = useApprovalNotes()
  const recaps = useMeetingRecaps(model, eventOf, ctx.real)
  const recapNotes = recaps.map((x) => ({
    id: `r:${x.id}`,
    kind: "meet",
    title: x.title,
    meta: `${hhmm(x.start)}–${hhmm(x.end)}`,
    ids: [x.id],
    acts: [{ label: t("calendar.summary"), run: () => actions.summary(x) }],
  }))
  const notes = useMemo(() => {
    const day = getDateTimeFormat(locale, FORM_DAY)
    const formMeta = (f) =>
      t("kadran.note.formMeta", {
        range:
          f.start.toDateString() === f.end.toDateString()
            ? day.format(f.start)
            : `${day.format(f.start)} – ${day.format(f.end)}`,
      })
    const base = noteItems(
      model,
      overdue,
      (k, n) => t(pluralKey(`kadran.count.${k}`, locale, n), { n }),
      ctx.real,
      forms.due,
      formMeta,
      more.skipInvites,
    )
    const invite = base.filter((x) => x.id === "n:invite")
    const rest = base.filter((x) => x.id !== "n:invite")
    return [
      ...more.top,
      ...approvalNotes,
      ...invite,
      ...more.mid,
      ...rest,
      ...briefNotes,
      ...more.end,
    ]
  }, [model, overdue, t, locale, ctx.real, forms.due, more, briefNotes, approvalNotes])
  return { notes, recaps, recapNotes, forms }
}
