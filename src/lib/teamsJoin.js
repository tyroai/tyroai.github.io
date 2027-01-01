import { notify } from "@/lib/notify"

const TEAMS_HOST = /(^|\.)teams\.(microsoft|live)\.com$/
const TEAMS_LINK =
  /https:\/\/teams\.(?:microsoft|live)\.com\/(?:l\/meetup-join|meet)\/[^\s<>"')\]]+/i

export function teamsLinkIn(text) {
  return (
    String(text ?? "")
      .match(TEAMS_LINK)?.[0]
      ?.replace(/&amp;/gi, "&") ?? null
  )
}

export function teamsAppUrl(joinUrl) {
  try {
    const u = new URL(joinUrl)
    return TEAMS_HOST.test(u.hostname) ? `msteams:${u.pathname}${u.search}${u.hash}` : null
  } catch {
    return null
  }
}

export function openInTeams(joinUrl, t) {
  const app = teamsAppUrl(joinUrl)
  if (!app || /Firefox\//.test(navigator.userAgent)) return false
  window.location.href = app
  notify.info(t("teams.opening"), {
    description: t("teams.notOpened"),
    action: {
      label: t("teams.openWeb"),
      onClick: () => window.open(joinUrl, "_blank", "noopener,noreferrer"),
    },
    duration: 9000,
  })
  return true
}

export function joinInTeams(e, joinUrl, t) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return false
  if (!teamsAppUrl(joinUrl) || /Firefox\//.test(navigator.userAgent)) return false
  e.preventDefault()
  return openInTeams(joinUrl, t)
}
