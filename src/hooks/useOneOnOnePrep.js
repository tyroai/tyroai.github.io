import { useCallback, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { useLocale } from "@/hooks/useLocale"

export function useOneOnOnePrep(prepare) {
  const { t, locale } = useLocale()
  const { instance, accounts } = useMsal()
  const [busy, setBusy] = useState(false)
  const run = useCallback(
    async (event) => {
      const account = accounts[0] ?? null
      if (!account) return prepare(event, t, locale)
      setBusy(true)
      let extra = null
      try {
        const [{ cachedDirectReports, loadDirectReports }, { loadErpReports }, oneOnOne, text] =
          await Promise.all([
            import("@/lib/directReports"),
            import("@/lib/erpTeam"),
            import("@/lib/oneOnOne"),
            import("@/lib/oneOnOneText"),
          ])
        const reports =
          (await loadErpReports(instance, account)) ??
          (
            cachedDirectReports(account.homeAccountId) ??
            (await loadDirectReports(instance, account))
          )?.people
        const person = oneOnOne.oneOnOneReport(event, reports, account.username)
        if (person) {
          const data = await oneOnOne.gatherOneOnOne(instance, account, person)
          extra = text.oneOnOneContext(person, data, t, locale)
        }
      } catch {
      } finally {
        setBusy(false)
      }
      prepare(event, t, locale, extra)
    },
    [accounts, instance, prepare, t, locale],
  )
  return { run, busy }
}
