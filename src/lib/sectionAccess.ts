import { catalogNameKey } from "@/lib/agentName"

export const BT_GROUP_ID: string =
  import.meta.env.VITE_RM_EDITOR_GROUP_ID ||
  import.meta.env.VITE_ADMIN_GROUP_ID ||
  "e9134608-29de-4768-89e4-cc6a0dd281e2"

type Answer = boolean | "unknown" | undefined

export interface Who {
  editor: Answer
  appAdmin: Answer
  authState: "anonymous" | "pending" | "unknown" | "ready"
  apps?: string[]
}

export interface Verdict {
  state: "pending" | "granted" | "denied" | "unknown"
  edit: boolean
}

export function sectionAccessFor(app: string, who: Who): Verdict {
  const { editor, appAdmin, authState, apps = [] } = who
  if (editor === true) return { state: "granted", edit: true }
  if (appAdmin === true) return { state: "granted", edit: false }
  const key = catalogNameKey(app)
  if (authState === "ready" && apps.some((a) => catalogNameKey(a) === key))
    return { state: "granted", edit: false }
  if (editor === undefined || appAdmin === undefined || authState === "pending")
    return { state: "pending", edit: false }
  if (editor === "unknown" || appAdmin === "unknown" || authState === "unknown")
    return { state: "unknown", edit: false }
  return { state: "denied", edit: false }
}
