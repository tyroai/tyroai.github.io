import {
  STATUS,
  graphGet,
  graphPatch,
  graphPost as graphRequestPost,
  graphPostNoContent,
  parseGraphDateTime,
  requestGraphScopes,
} from "@/lib/graph"
import { replyHtml } from "./oofModel"
import { isoMinutes } from "./presenceModel"

export const PRESENCE_SCOPES = ["Presence.ReadWrite"]
export const OOF_SCOPES = ["MailboxSettings.ReadWrite"]

export const needsConsent = (res) => res?.status === STATUS.denied && !res.httpStatus

export async function withConsent(instance, account, scopes, call) {
  const first = await call()
  if (!needsConsent(first)) return first
  const granted = await requestGraphScopes(instance, account, scopes)
  return granted ? call() : first
}

export const readPresence = (instance, account) =>
  graphGet(instance, account, { path: "/me/presence", scopes: PRESENCE_SCOPES, quiet: true })

export const setPresence = (instance, account, choice, minutes) =>
  graphPostNoContent(instance, account, {
    path: "/me/presence/setUserPreferredPresence",
    scopes: PRESENCE_SCOPES,
    body: { availability: choice, activity: choice, expirationDuration: isoMinutes(minutes) },
  })

export const clearPresence = (instance, account) =>
  graphPostNoContent(instance, account, {
    path: "/me/presence/clearUserPreferredPresence",
    scopes: PRESENCE_SCOPES,
    body: {},
  })

export async function readOof(instance, account) {
  const res = await graphGet(instance, account, {
    path: "/me/mailboxSettings/automaticRepliesSetting",
    scopes: OOF_SCOPES,
    quiet: true,
  })
  if (res.status !== STATUS.ready) return res
  const s = res.data ?? {}
  return {
    ...res,
    data: {
      status: s.status ?? "disabled",
      start: parseGraphDateTime(s.scheduledStartDateTime),
      end: parseGraphDateTime(s.scheduledEndDateTime),
      audience: s.externalAudience ?? "all",
    },
  }
}

const utc = (d) => ({ dateTime: d.toISOString().slice(0, 19), timeZone: "UTC" })

export function saveOof(instance, account, { status, start, end, internal, external, audience }) {
  const setting = { status }
  if (status !== "disabled") {
    setting.internalReplyMessage = replyHtml(internal ?? "")
    setting.externalReplyMessage = replyHtml(external ?? "")
    setting.externalAudience = audience ?? "all"
  }
  if (status === "scheduled") {
    setting.scheduledStartDateTime = utc(start)
    setting.scheduledEndDateTime = utc(end)
  }
  return graphPatch(instance, account, {
    path: "/me/mailboxSettings",
    scopes: OOF_SCOPES,
    body: { automaticRepliesSetting: setting },
  })
}

const CAL_SCOPES = ["Calendars.ReadWrite"]

export const createBlock = (instance, account, { start, end, subject }) =>
  graphRequestPost(instance, account, {
    path: "/me/events",
    scopes: CAL_SCOPES,
    body: {
      subject,
      start: utc(start),
      end: utc(end),
      showAs: "busy",
      isReminderOn: false,
      sensitivity: "private",
    },
  })

export const moveBlockEnd = (instance, account, id, end) =>
  graphPatch(instance, account, {
    path: `/me/events/${encodeURIComponent(id)}`,
    scopes: CAL_SCOPES,
    body: { end: utc(end) },
  })

const PROBE = {
  calendar: { scopes: CAL_SCOPES, path: "/me/calendar?$select=id" },
  teams: { scopes: PRESENCE_SCOPES, path: "/me/presence" },
}

export async function ensureScopes(instance, account, name) {
  const probe = PROBE[name]
  const res = await graphGet(instance, account, {
    path: probe.path,
    scopes: probe.scopes,
    quiet: true,
  })
  if (!needsConsent(res)) return res.status === STATUS.ready
  return requestGraphScopes(instance, account, probe.scopes)
}
