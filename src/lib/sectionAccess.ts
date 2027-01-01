// Bölümlerin kapısı (tyroProject, tyroTicket; fail-closed). Görme: uygulama yöneticisi ∨ BT'nin Entra grubu ∨
// Güvenlik › Yetkiler'de bölümün adı. Cevap gelene dek "pending"; soru sorulamadıysa "unknown" (ret
// değildir). Görevli aynı kuralı uygular: `api/lib/tyroSection.js`.
import { catalogNameKey } from "@/lib/agentName"

// Dağıtıma göre değişebilir: VITE_RM_EDITOR_GROUP_ID (eski ad VITE_ADMIN_GROUP_ID da okunur).
export const BT_GROUP_ID: string =
  import.meta.env.VITE_RM_EDITOR_GROUP_ID ||
  import.meta.env.VITE_ADMIN_GROUP_ID ||
  "e9134608-29de-4768-89e4-cc6a0dd281e2"

type Answer = boolean | "unknown" | undefined

export interface Who {
  /** BT grubunda mı. */
  editor: Answer
  appAdmin: Answer
  authState: "anonymous" | "pending" | "unknown" | "ready"
  /** Yetki satırındaki uygulama adları. */
  apps?: string[]
}

export interface Verdict {
  state: "pending" | "granted" | "denied" | "unknown"
  /** BT grubu: tyroProject'te düzenleme hakkı. */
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
