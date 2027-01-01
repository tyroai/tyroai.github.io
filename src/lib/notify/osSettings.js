
function isStandalone() {
  if (typeof window === "undefined") return false
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  )
}

export function osNotificationSettings() {
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent

  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (/Macintosh/i.test(ua) && typeof navigator !== "undefined" && navigator.maxTouchPoints > 1)

  if (isIOS) {
    return {
      os: "ios",
      url: null,
      hintKey: isStandalone() ? "chat.notify.help.ios" : "chat.notify.help.iosInstall",
    }
  }

  if (/Mac/i.test(ua)) {
    return {
      os: "mac",
      url: "x-apple.systempreferences:com.apple.preference.notifications",
      hintKey: "chat.notify.help.mac",
    }
  }
  if (/Windows/i.test(ua)) {
    return {
      os: "windows",
      url: "ms-settings:notifications",
      hintKey: "chat.notify.help.windows",
    }
  }
  return { os: "other", url: null, hintKey: "chat.notify.help.generic" }
}
