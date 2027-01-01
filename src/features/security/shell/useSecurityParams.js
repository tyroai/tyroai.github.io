import { useCallback, useMemo } from "react"
import { useSearchParams } from "react-router-dom"
import { ROLES } from "@/features/security/lib/authzPeople"

export const TABS = ["users", "apps", "requests", "errors", "sessions", "app"]

export function useSecurityParams() {
  const [params, setParams] = useSearchParams()
  const rawTab = params.get("tab")
  const rawRole = params.get("role")
  const q = params.get("q") ?? ""
  const appsKey = params.getAll("app").join("\n")
  const apps = useMemo(() => (appsKey ? appsKey.split("\n") : []), [appsKey])

  const update = useCallback(
    (patch) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [key, value] of Object.entries(patch)) {
            if (key === "apps") {
              next.delete("app")
              for (const a of value ?? []) next.append("app", a)
            } else if (!value || (key === "role" && value === "all")) next.delete(key)
            else next.set(key, value)
          }
          return next
        },
        { replace: true },
      ),
    [setParams],
  )

  return {
    tab: TABS.includes(rawTab) ? rawTab : "users",
    q,
    role: ROLES.includes(rawRole) ? rawRole : "all",
    apps,
    update,
  }
}
