import { STATUS, graphPost } from "@/lib/graph"
import { VOID_STATUSES } from "@/lib/selfServiceStatus"

export const OOF_SETTINGS_URL = "https://outlook.office.com/mail/options/mail/automaticReplies"
export const OOF_TTL = 6 * 3_600_000

const graphTime = (v) => {
  if (!v?.dateTime) return null
  const ms = Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(v.dateTime) ? v.dateTime : `${v.dateTime}Z`)
  return Number.isNaN(ms) ? null : ms
}

export async function fetchOwnOof(instance, account) {
  const address = account?.username
  if (!address) return { status: STATUS.error }
  const res = await graphPost(instance, account, {
    path: "/me/getMailTips",
    scopes: ["Mail.Read"],
    body: { EmailAddresses: [address], MailTipsOptions: "automaticReplies" },
  })
  if (res.status !== STATUS.ready) return { status: res.status }
  const tip = res.data?.value?.[0]?.automaticReplies ?? {}
  return {
    status: STATUS.ready,
    data: { on: Boolean(String(tip.message ?? "").trim()), end: graphTime(tip.scheduledEndTime) },
  }
}

const dayStart = (d) => new Date(new Date(d).setHours(0, 0, 0, 0)).getTime()

export function onLeaveToday(leaves, now) {
  if (!Array.isArray(leaves)) return null
  const today = dayStart(now)
  return leaves.some(
    (l) =>
      l?.start &&
      !VOID_STATUSES.includes(l.statusKind) &&
      dayStart(l.start) <= today &&
      today <= dayStart(l.end ?? l.start),
  )
}

export function oofReminder(oof, onLeave, now) {
  if (!oof?.on) return false
  if (oof.end != null && oof.end > now) return false
  return onLeave !== true
}
