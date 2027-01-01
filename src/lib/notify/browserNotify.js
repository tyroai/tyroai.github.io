
import { interruptsMuted } from "@/lib/quietMode"

function isMacOS() {
  if (typeof navigator === "undefined") return false
  return /Mac/i.test(navigator.userAgent) && !/iPhone|iPad|iPod/i.test(navigator.userAgent)
}

export function notificationsSupported() {
  return typeof window !== "undefined" && typeof window.Notification === "function"
}

export function getPermission() {
  if (!notificationsSupported()) return "unsupported"
  const p = window.Notification.permission
  return p === "granted" || p === "denied" ? p : "default"
}

export async function requestNotificationPermission() {
  if (!notificationsSupported()) return "unsupported"
  try {
    const result = await window.Notification.requestPermission()
    return result === "granted" || result === "denied" ? result : "default"
  } catch {
    return getPermission()
  }
}

let active = null
let activeTag = null

async function swRegistration() {
  if (typeof navigator === "undefined" || !navigator.serviceWorker) return null
  try {
    const reg = await navigator.serviceWorker.getRegistration()
    return reg && typeof reg.showNotification === "function" ? reg : null
  } catch {
    return null
  }
}

export async function showNotification({
  title,
  body,
  tag = "tyro-chat",
  actions = [],
  onClick,
  urgent = false,
}) {
  if (getPermission() !== "granted") return false
  if (!urgent && interruptsMuted()) return false

  const options = {
    body,
    tag,
    icon: `${import.meta.env.BASE_URL}favicon.svg`,
    badge: `${import.meta.env.BASE_URL}favicon.svg`,
  }

  if (!isMacOS()) options.requireInteraction = true

  const reg = await swRegistration()
  if (reg) {
    try {
      await closeActiveNotification()
      await reg.showNotification(title, { ...options, actions: actions.slice(0, 2) })
      activeTag = tag
      return true
    } catch {
    }
  }

  try {
    await closeActiveNotification()
    const n = new window.Notification(title, options)
    n.onclick = () => {
      try {
        window.focus()
      } catch {
      }
      n.close()
      active = null
      onClick?.()
    }
    active = n
    activeTag = null
    return true
  } catch {
    return false
  }
}

export async function closeActiveNotification() {
  try {
    active?.close()
  } catch {
  }
  active = null

  if (!activeTag) return
  const tag = activeTag
  activeTag = null
  try {
    const reg = await swRegistration()
    const shown = (await reg?.getNotifications({ tag })) ?? []
    for (const n of shown) n.close()
  } catch {
  }
}

export function onNotificationAction(handler) {
  if (typeof navigator === "undefined" || !navigator.serviceWorker) return () => {}
  const listener = (event) => {
    if (event.data?.type !== "tyro:notification-action") return
    console.log("[tyro-notify] action received", event.data.action)
    handler(event.data.action)
  }
  navigator.serviceWorker.addEventListener("message", listener)
  try {
    navigator.serviceWorker.startMessages?.()
  } catch {
  }

  navigator.serviceWorker
    .getRegistration()
    .then((reg) => reg?.update())
    .catch(() => {
    })

  return () => navigator.serviceWorker.removeEventListener("message", listener)
}
