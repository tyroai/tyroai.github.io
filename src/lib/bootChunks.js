import { bootHint } from "./bootHint"

export const loadApp = () => import("@/App.jsx")
export const loadLogin = () =>
  import("@/features/auth/LoginPage").then((m) => ({ default: m.LoginPage }))

export function warmBootChunk({ signedIn = false } = {}) {
  const hint = signedIn ? "app" : bootHint()
  if (hint === "app") loadApp().catch(() => {})
  else if (hint === "login") loadLogin().catch(() => {})
}
