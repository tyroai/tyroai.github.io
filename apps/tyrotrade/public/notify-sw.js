
const LOG = "[tyrotrade-notify-sw]"

self.addEventListener("notificationclick", (event) => {
  const action = event.action || "open"
  console.log(LOG, "click", { action })
  event.notification.close()
  if (action === "dismiss") return

  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true })
      const sameOrigin = all.filter((c) => c.url.startsWith(self.location.origin))
      console.log(
        LOG,
        "clients",
        sameOrigin.map((c) => ({ url: c.url, focused: c.focused, visibility: c.visibilityState })),
      )
      const existing = sameOrigin.find((c) => c.url.includes("/chat")) ?? sameOrigin[0]

      if (existing) {
        existing.postMessage({ type: "tyrotrade:notification-action", action })

        let focused = false
        try {
          const client = await existing.focus()
          focused = Boolean(client?.focused ?? true)
        } catch (err) {
          console.log(LOG, "focus() rejected", err?.message || err)
        }
        console.log(LOG, "focus result", { focused })
        if (focused) return
        console.log(LOG, "focus refused — opening a window instead")
      }

      await self.clients.openWindow(`${self.location.origin}/chat`)
    })(),
  )
})
