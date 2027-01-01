import { useMemo } from "react"
import { useMsal } from "@azure/msal-react"
import { useCelebrations } from "@/hooks/useCelebrations"
import { useMyProfileDetails } from "@/hooks/useMyProfileDetails"
import { identitySet, myCelebrationFrom } from "@/lib/myCelebration"

export function useMyIdentity() {
  const { accounts } = useMsal()
  const upn = accounts[0]?.username ?? ""
  const { details } = useMyProfileDetails()
  const mail = details?.mail ?? ""
  const dirUpn = details?.upn ?? ""
  return useMemo(() => identitySet(upn, mail, dirUpn), [upn, mail, dirUpn])
}

export function useMyCelebration() {
  const cel = useCelebrations()
  const ids = useMyIdentity()
  const mine = myCelebrationFrom(cel, ids)
  const birthday = !!mine?.birthday
  const years = mine?.anniversary?.years ?? 0
  const startYear = mine?.anniversary?.startYear ?? 0
  return useMemo(
    () =>
      birthday || years ? { birthday, anniversary: years ? { years, startYear } : null } : null,
    [birthday, years, startYear],
  )
}
