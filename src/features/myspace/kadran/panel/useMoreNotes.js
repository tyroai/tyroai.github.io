import { useMemo, useSyncExternalStore } from "react"
import { useMsal } from "@azure/msal-react"
import { requestControl } from "@/components/layout/control/controlIntent"
import { useLocale } from "@/hooks/useLocale"
import { useMyManager } from "@/hooks/useMyManager"
import { getDateTimeFormat, pluralKey } from "@/lib/intl-cache"
import { clashInvites, followUp, importantMail, leavePrep, weekGlance } from "../lib/moreNotes"
import { hhmm } from "../lib/dayModel"
import { shortTitle } from "../lib/kadranText"
import { markSeen, parseSeen, readSeenRaw, subscribeSeen } from "../lib/noteSeen"
import { useRequestWatch } from "../useRequestWatch"

const DAY = { day: "numeric", month: "short" }
const WEEKDAY = { weekday: "long" }
const none = () => ""
const ymd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

/**
 * TYRO'nun ek notları, metin ve eylemleriyle (kurallar `lib/moreNotes`, `lib/requestWatch`):
 * `top` listenin başına (izin öncesi, talep haberi, çakışan davet), `mid` davetlerden sonra
 * (toplantı takibi, önemli posta), `end` sona (uzun onay, pazartesi özeti). `skipInvites`: çakışma
 * notunda gösterilen davetler genel davet notunda sayılmaz.
 */
export function useMoreNotes({ model, real, nowMs, env, leaves, actions, navigate }) {
  const { t, locale } = useLocale()
  const { accounts } = useMsal()
  const me = accounts[0]?.username ?? ""
  const manager = useMyManager()
  const seenRaw = useSyncExternalStore(subscribeSeen, readSeenRaw, none)
  const watch = useRequestWatch(leaves, nowMs)
  const events = env?.ctx?.cal?.events
  const messages = env?.ctx?.mail?.messages
  const minute = Math.floor(nowMs / 60_000)

  return useMemo(() => {
    const now = new Date(minute * 60_000)
    const seen = parseSeen(seenRaw)
    const day = getDateTimeFormat(locale, DAY)
    const range = (a, b) =>
      a.toDateString() === b.toDateString() ? day.format(a) : `${day.format(a)} – ${day.format(b)}`
    const count = (k, n, vars = {}) => t(pluralKey(`kadran.count.${k}`, locale, n), { n, ...vars })
    const go = (to, key) => () => {
      if (key) markSeen(key)
      navigate(to)
    }
    const top = []
    const mid = []
    const end = []

    const prep = leavePrep(leaves, events, now)
    if (prep) {
      const r = range(prep.start, prep.end)
      top.push({
        id: "n:prep",
        kind: "leave",
        ids: [],
        title: prep.days === 1 ? t("kadran.note.prepTomorrow") : count("notePrep", prep.days),
        meta: prep.meetings
          ? count("prepMeet", prep.meetings, { range: r })
          : t("kadran.note.prepFree", { range: r }),
        acts: [
          { label: t("kadran.act.autoReply"), run: () => requestControl("open") },
          { label: t("kadran.act.calendar"), run: go(`/plan?day=${ymd(prep.start)}`) },
        ],
      })
    }

    for (const n of watch.news.slice(0, 2)) {
      const r = n.record
      const ref = r.kind === "leave" ? r.id : (r.number ?? r.id)
      top.push({
        id: `n:st:${n.key}`,
        kind: n.to === "approved" ? "leave" : "task",
        ids: [],
        title: t(`kadran.note.st.${r.kind}.${n.to}`),
        meta:
          r.kind === "leave" && r.start
            ? range(new Date(r.start), new Date(r.end ?? r.start))
            : String(ref ?? ""),
        acts: [
          {
            label: t("kadran.act.see"),
            run: go(
              `/self-service?tab=${r.kind}&ref=${encodeURIComponent(ref)}`,
              `st:${n.key}:${n.to}`,
            ),
          },
        ],
      })
    }

    const clashes = clashInvites(model, real).slice(0, 2)
    for (const { invite, other } of clashes)
      top.push({
        id: `n:clash:${invite.id}`,
        kind: "meet",
        ids: [invite.id, other.id],
        title: t("kadran.note.clash", { title: shortTitle(invite.title, 36) }),
        meta: t("kadran.note.clashMeta", {
          time: hhmm(invite.start),
          other: shortTitle(other.title, 30),
        }),
        invite,
      })

    const follow = followUp(model, real, seen)
    if (follow)
      mid.push({
        id: `n:follow:${follow.id}`,
        kind: "meet",
        ids: [follow.id],
        title: t("kadran.note.follow", { title: shortTitle(follow.title, 36) }),
        meta: t("kadran.note.followMeta"),
        acts: [
          {
            label: t("calendar.summary"),
            run: () => {
              markSeen(`follow:${follow.id}`)
              actions.summary(follow)
            },
          },
        ],
      })

    const mails = importantMail(messages, { me, manager: manager?.address, now: now.getTime() })
    if (mails.length) {
      const m = mails[0]
      mid.push({
        id: "n:mail",
        kind: "meet",
        ids: [],
        title: count("noteMail", mails.length),
        meta: `${m.from?.emailAddress?.name || m.from?.emailAddress?.address || ""} · ${m.subject || ""}`,
        acts: m.webLink ? [{ label: t("kadran.act.read"), href: m.webLink }] : [],
      })
    }

    if (watch.waiting.length) {
      const w = watch.waiting[0]
      const ref = w.kind === "leave" ? w.id : (w.number ?? w.id)
      end.push({
        id: "n:wait",
        kind: "task",
        ids: [],
        title: count("noteWait", watch.waiting.length),
        meta: t(`kadran.note.kind.${w.kind}`, {
          ref:
            w.kind === "leave" && w.start
              ? range(new Date(w.start), new Date(w.end ?? w.start))
              : String(ref ?? ""),
        }),
        acts: [
          {
            label: t("kadran.act.see"),
            run: go(`/self-service?tab=${w.kind}&ref=${encodeURIComponent(ref)}`),
          },
        ],
      })
    }

    const week = weekGlance(events, now, seen)
    if (week)
      end.push({
        id: "n:week",
        kind: "meet",
        ids: [],
        title: count("noteWeek", week.n),
        meta: t("kadran.note.weekMeta", {
          hours: week.hours.toLocaleString(locale),
          day: getDateTimeFormat(locale, WEEKDAY).format(week.busiest),
        }),
        acts: [{ label: t("kadran.act.calendar"), run: go("/plan", week.key) }],
      })

    return { top, mid, end, skipInvites: new Set(clashes.map((c) => c.invite.id)) }
  }, [
    minute,
    seenRaw,
    locale,
    t,
    leaves,
    events,
    model,
    real,
    watch,
    messages,
    me,
    manager,
    actions,
    navigate,
  ])
}
