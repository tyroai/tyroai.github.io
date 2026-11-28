import { notify } from "@/lib/notify"

const TEAMS_HOST = /(^|\.)teams\.(microsoft|live)\.com$/
const TEAMS_LINK =
  /https:\/\/teams\.(?:microsoft|live)\.com\/(?:l\/meetup-join|meet)\/[^\s<>"')\]]+/i

/**
 * Metinde (davetin önizlemesi, yer alanı) geçen Teams katılma linki. Outlook'un
 * klasik Teams eklentisiyle kurulan toplantı Graph'ta "çevrimiçi" işaretlenmiyor
 * (`onlineMeeting` boş); link yalnız davet metninde duruyor.
 */
export function teamsLinkIn(text) {
  // HTML'den gelen metinde "&" kaçışlı kalabiliyor; Graph JoinWebUrl araması tam eşleşme ister.
  return (
    String(text ?? "")
      .match(TEAMS_LINK)?.[0]
      ?.replace(/&amp;/gi, "&") ?? null
  )
}

/** Teams katılma linkinin masaüstü uygulama karşılığı (`msteams:`); Teams değilse null. */
export function teamsAppUrl(joinUrl) {
  try {
    const u = new URL(joinUrl)
    return TEAMS_HOST.test(u.hostname) ? `msteams:${u.pathname}${u.search}${u.hash}` : null
  } catch {
    return null
  }
}

/**
 * Teams toplantısını masaüstü uygulamasında açar (`msteams:`, Outlook'un yolu). Uygulamanın kurulu
 * olup olmadığı tarayıcıdan güvenilir bilinemiyor; web'i kendiliğinden açmak iki kez katılmaya yol
 * açabilirdi — bu yüzden bildirimde "Tarayıcıda katıl". Firefox bilinmeyen protokolde sayfayı hata
 * sayfasına götürür: orada açmaz (`false`), çağıran web'i açar. Teams linki değilse de `false`.
 */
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

/**
 * "Katıl" bağlantısının tıklaması: önce Teams masaüstü uygulaması (`openInTeams`). Cmd/Ctrl/Shift/
 * orta tık eskisi gibi web'de yeni sekme (bağlantının kendi davranışı).
 */
export function joinInTeams(e, joinUrl, t) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return false
  if (!teamsAppUrl(joinUrl) || /Firefox\//.test(navigator.userAgent)) return false
  e.preventDefault()
  return openInTeams(joinUrl, t)
}
