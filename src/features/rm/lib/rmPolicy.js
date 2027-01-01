// tyroProject kapısı: kural bölümlerin ortak kuralı (`lib/sectionAccess.ts`). Düzenleme BT'nin Entra grubunda
// ("BT Tyrotech Business"; TYRO'da gruba bakan tek kural).
import { sectionAccessFor } from "@/lib/sectionAccess"

export const RM_APP = "tyroProject"
const DEV_KEY = "tyro-dev-rm"

export const rmAccessFor = (who) => sectionAccessFor(RM_APP, who)

/** Yalnız geliştirmede: `?devrm=edit|view|none` MSAL'sız gezide rolü seçer (`?devauth=1` ile). */
export function readDevRmRole() {
  if (!import.meta.env.DEV || typeof window === "undefined") return null
  const param = new URLSearchParams(window.location.search).get("devrm")
  if (param) window.sessionStorage.setItem(DEV_KEY, param)
  const v = window.sessionStorage.getItem(DEV_KEY)
  return ["edit", "view", "none"].includes(v) ? v : null
}
