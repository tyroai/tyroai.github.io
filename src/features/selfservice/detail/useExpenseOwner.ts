import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { fetchExpenseOwner, type OwnerResult } from "@/features/selfservice/lib/expenseOwner"
import { createSessionCache } from "@/lib/sessionCache"

// e-posta → sonuç. Başkasının adı, sicili ve yöneticisi: yalnız bellekte, çıkışta düşer.
const cache = createSessionCache({ name: "expenseOwner" })

const IDLE: OwnerResult = { status: "idle", person: null }
const LOADING: OwnerResult = { status: "loading", person: null }

/**
 * Masrafın sahibi başkasıysa (`email`, `erpRecord` › `owner`) onun kişi bilgisi; değilse `idle`.
 * Okunamazsa `status` hata, `person` null: form ekrandaki adla basılmaz, düğmeler beklemez.
 */
export function useExpenseOwner(email: string | null | undefined): OwnerResult {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = String(email ?? "")
    .trim()
    .toLowerCase()
  const [state, setState] = useState<{ key: string; value: OwnerResult } | null>(null)

  useEffect(() => {
    if (!key || !account || cache.has(key)) return undefined
    let alive = true
    cache
      .dedupe(key, (commit: (v: OwnerResult) => boolean) =>
        fetchExpenseOwner(instance, account, key).then((value) => {
          if (value.person && !value.partial) commit(value)
          return value
        }),
      )
      .then((value: OwnerResult) => alive && setState({ key, value }))
    return () => {
      alive = false
    }
  }, [key, instance, account])

  if (!key) return IDLE
  return (cache.get(key) as OwnerResult | undefined) ?? (state?.key === key ? state.value : LOADING)
}
