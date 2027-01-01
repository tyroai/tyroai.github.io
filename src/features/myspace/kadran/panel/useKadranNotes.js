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

/**
 * TYRO'nun notları — Özet'in "N notu" ve Akış'ın "TYRO'nun notları" bölümü aynı listeyi okur:
 * izin öncesi, talep haberi, onay bekleyen talepler, çakışan ve bekleyen davetler, takip ve önemli posta, imzalı form,
 * gecikenler, brifingin öteki maddeleri (posta, Ticket, Keşfet), uzun onay ve haftanın özeti.
 * `recapNotes`: bugün biten toplantılardan Copilot özeti olanlar. `forms.markSent`: Verdim.
 */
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
  // TYRO brifinginin öteki maddeleri (posta, Ticket, Keşfet): brifing kartı Kadran'da varsayılan değil.
  const briefNotes = useBriefNotes(env)
  // Onayını bekleyen talepler (Onaylarım'ın ortak listesi).
  const approvalNotes = useApprovalNotes()
  // Bugün biten toplantılardan Copilot özeti gerçekten olanlar: "N toplantı özetin var", açılınca Özet.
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
    // Sıra: zamana bağlı olanlar önce (izin öncesi, talep haberi), onayını bekleyenler, çakışma ve davet, sonra takip ve
    // posta, sonra form ve gecikenler, brifingin öteki maddeleri; uzun onay ve haftanın özeti sonda.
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
