import { useMemo } from "react"
import { useBrief } from "@/hooks/useBrief"
import { useLocale } from "@/hooks/useLocale"
import { getNumberFormat } from "@/lib/intl-cache"
import { requestPanel } from "@/lib/panelBus"
import { TIBOT_PATH } from "@/lib/tibotPolicy"

export function useBriefNotes(env) {
  const { t, locale } = useLocale()
  const brief = useBrief(env.ctx)
  const items = brief.items
  return useMemo(() => {
    const num = getNumberFormat(locale)
    const out = []
    for (const it of items) {
      const n = num.format(it.n)
      if (it.id === "mail")
        out.push({
          id: "n:unread",
          kind: "meet",
          ids: [],
          title: t("kadran.brief.mail", { n }),
          meta: it.important ? t("kadran.brief.important", { n: num.format(it.important) }) : "",
          acts: [{ label: t("kadran.act.open"), run: () => requestPanel("mail") }],
        })
      else if (it.id === "tibot")
        out.push({
          id: "n:tibot",
          kind: "ticket",
          ids: [],
          title: t("kadran.brief.tibot", { n }),
          meta: it.late ? t("kadran.brief.tibotLate", { n: num.format(it.late) }) : "",
          to: TIBOT_PATH,
          actLabel: "kadran.act.see",
        })
      else if (it.id === "tibotWaiting")
        out.push({
          id: "n:tibotWaiting",
          kind: "ticket",
          ids: [],
          title: t("kadran.brief.tibotWaiting", { n }),
          meta: "",
          to: TIBOT_PATH,
          actLabel: "kadran.act.see",
        })
      else if (it.id === "feed")
        out.push({
          id: "n:feed",
          kind: "meet",
          ids: [],
          title: t("kadran.brief.feed", { n }),
          meta: "",
          to: "/feed",
          actLabel: "kadran.act.see",
        })
    }
    return out
  }, [items, t, locale])
}
