import { useEffect, useMemo } from "react"
import { useLocale } from "@/hooks/useLocale"
import { causeOf, causeText } from "@/lib/causeText"
import { isMsalConfigured, msalInstance } from "@/lib/msal"
import { suspectSession } from "@/lib/sessionHealth"

export function useCause(detail) {
  const { t } = useLocale()
  const reauth = useMemo(() => causeOf(detail ? String(detail) : "")?.kind === "reauth", [detail])
  useEffect(() => {
    if (reauth && isMsalConfigured) suspectSession(msalInstance).catch(() => {})
  }, [reauth])
  return useMemo(() => causeText(t, detail), [detail, t])
}
