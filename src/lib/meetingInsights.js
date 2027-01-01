import { graphGet, requestGraphScopes, STATUS } from "@/lib/graph"
import { isExternalMeeting } from "@/lib/meetingTenant"

const SCOPES = ["OnlineMeetings.Read", "OnlineMeetingAiInsight.Read.All"]
export const INSIGHT = { ...STATUS, none: "none", loading: "loading" }

export function meetingThreadId(joinUrl) {
  try {
    const m = new URL(joinUrl).pathname.match(/\/l\/meetup-join\/([^/]+)/)
    const id = m ? decodeURIComponent(m[1]) : ""
    return id.startsWith("19:") ? id : null
  } catch {
    return null
  }
}

export function meetingChatUrl(joinUrl, threadId) {
  const id = threadId ?? meetingThreadId(joinUrl)
  return id ? `https://teams.microsoft.com/l/chat/${encodeURIComponent(id)}/conversations` : null
}

const HOUR = 3600000

export function pickInsight(list, start, end) {
  const from = start.getTime() - 0.25 * HOUR
  const to = end.getTime() + 6 * HOUR
  return (
    (list ?? [])
      .filter((x) => {
        const at = Date.parse(x.endDateTime || x.createdDateTime)
        return Number.isFinite(at) && at >= from && at <= to
      })
      .sort(
        (a, b) =>
          Date.parse(b.endDateTime || b.createdDateTime) -
          Date.parse(a.endDateTime || a.createdDateTime),
      )[0] ?? null
  )
}

const clean = (s) => String(s ?? "").trim()

export function normalizeInsight(data) {
  const notes = (data?.meetingNotes ?? [])
    .map((n) => ({
      title: clean(n.title),
      text: clean(n.text),
      subpoints: (n.subpoints ?? [])
        .map((p) => ({ title: clean(p.title), text: clean(p.text) }))
        .filter((p) => p.title || p.text),
    }))
    .filter((n) => n.title || n.text || n.subpoints.length)
  const actions = (data?.actionItems ?? [])
    .map((a) => ({ title: clean(a.title), text: clean(a.text), owner: clean(a.ownerDisplayName) }))
    .filter((a) => a.title || a.text)
  const mentions = (data?.viewpoint?.mentionEvents ?? [])
    .map((m) => ({
      at: m.eventDateTime ? new Date(m.eventDateTime) : null,
      speaker: clean(m.speaker?.user?.displayName),
      text: clean(m.transcriptUtterance),
    }))
    .filter((m) => m.text)
  return { notes, actions, mentions }
}

export function insightText(insight, { title, when }, labels) {
  const lines = [title, when, ""]
  if (insight.notes.length) {
    lines.push(labels.notes)
    for (const n of insight.notes) {
      lines.push(`• ${[n.title, n.text].filter(Boolean).join(": ")}`)
      for (const p of n.subpoints)
        lines.push(`   – ${[p.title, p.text].filter(Boolean).join(": ")}`)
    }
    lines.push("")
  }
  if (insight.actions.length) {
    lines.push(labels.actions)
    for (const a of insight.actions) {
      const body = [a.title, a.text].filter(Boolean).join(": ")
      lines.push(`☐ ${body}${a.owner ? ` (${labels.owner(a.owner)})` : ""}`)
    }
  }
  return lines.join("\n").trim()
}

export const clip = (text, max, more = "…") =>
  text.length > max ? `${text.slice(0, max - more.length).trimEnd()}${more}` : text

const meIds = new Map()
export function forgetMeetingIdentity() {
  meIds.clear()
}
function myId(instance, account) {
  const key = account?.homeAccountId ?? ""
  if (!meIds.has(key)) {
    const p = graphGet(instance, account, { path: "/me?$select=id", scopes: ["User.Read"] })
    meIds.set(key, p)
    p.then((r) => r.status !== STATUS.ready && meIds.delete(key))
  }
  return meIds.get(key)
}

const MAX_PARALLEL = 3
let running = 0
const waiting = []
function limited(task) {
  return new Promise((resolve, reject) => {
    const run = () => {
      running += 1
      task()
        .then(resolve, reject)
        .finally(() => {
          running -= 1
          waiting.shift()?.()
        })
    }
    if (running < MAX_PARALLEL) run()
    else waiting.push(run)
  })
}

const EXPECTED = [403]

async function runOnce(instance, account, event) {
  const me = await myId(instance, account)
  if (me.status !== STATUS.ready) return { status: me.status }
  const filter = encodeURIComponent(`JoinWebUrl eq '${event.joinUrl.replace(/'/g, "''")}'`)
  const om = await graphGet(instance, account, {
    path: `/me/onlineMeetings?$filter=${filter}`,
    scopes: SCOPES,
    retry: 1,
    expect: EXPECTED,
  })
  if (om.status !== STATUS.ready) return { status: om.status, httpStatus: om.httpStatus }
  const meeting = om.data?.value?.[0]
  if (!meeting) return { status: INSIGHT.none }
  const threadId = meeting.chatInfo?.threadId ?? null
  const base = `/copilot/users/${encodeURIComponent(me.data.id)}/onlineMeetings/${encodeURIComponent(meeting.id)}/aiInsights`
  const list = await graphGet(instance, account, {
    path: base,
    scopes: SCOPES,
    retry: 1,
    expect: EXPECTED,
  })
  if (list.status !== STATUS.ready)
    return { status: list.status, httpStatus: list.httpStatus, threadId }
  const picked = pickInsight(list.data?.value, event.start, event.end)
  if (!picked) return { status: INSIGHT.none, threadId }
  const detail = await graphGet(instance, account, {
    path: `${base}/${encodeURIComponent(picked.id)}`,
    scopes: SCOPES,
    retry: 1,
    expect: EXPECTED,
  })
  if (detail.status !== STATUS.ready)
    return { status: detail.status, httpStatus: detail.httpStatus, threadId }
  const insight = normalizeInsight(detail.data)
  const empty = !insight.notes.length && !insight.actions.length
  return { status: empty ? INSIGHT.none : STATUS.ready, threadId, insight }
}

export async function fetchMeetingInsight(instance, account, event) {
  if (!event?.joinUrl) return { status: INSIGHT.none }
  if (isExternalMeeting(event.joinUrl, account?.tenantId))
    return { status: INSIGHT.none, external: true }
  const res = await limited(() => runOnce(instance, account, event))
  return res.status === STATUS.denied && !res.httpStatus ? { ...res, needsConsent: true } : res
}

export const grantMeetingScopes = (instance, account) =>
  requestGraphScopes(instance, account, SCOPES)
