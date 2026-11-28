import { useEffect, useMemo, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { COMPANIES } from "@/data/hrValues"
import { fetchExpenseOwners } from "@/features/selfservice/lib/expenseOwnersApi"
import { ownersCache } from "@/features/selfservice/lib/expenseOwnersCache"
import { isMsalConfigured } from "@/lib/msal"

/**
 * Masraf formunun "Kimin adına" listesi: kişinin kendisi + yetki verenler (İK'nın vekâlet tablosu).
 * `status`: "loading" · "ready" · "error". Önbellek 1 saat, bellekte (`lib/expenseOwnersCache`):
 * form yeniden açılınca liste beklemeden gelir; Self Servis'in Yenile'si siler. Okunamazsa form
 * "yalnız kendim" çalışır (hata önbelleğe girmez, sonraki açılış yeniden sorar).
 * Dönen nesne liste değişmedikçe aynı: masrafın başlığı her tuşta yeniden çizilmesin (`memo`).
 *
 * `me` (Self Servis profili: `{ name, companyCode }`): "Kendim" yerine yazılan ad (`name`; yoksa
 * oturumun adı) ve formun açıldığı şirket (`company`): İK görünümünün şirket kodu şirket
 * listesinde varsa o kod — başlıkta listeden seçilmiş gibi kod · tam adıyla gelir. Kod yoksa (İK
 * kaydı bulunamadı) ya da listede değilse boş: form "Kendi şirketim" ile açılır. Graph'tan gelen
 * şirket adı sayılmaz. Kimin adına yine SELF gönderilir: İK MCP'si kişiyi kendisi çözer.
 */
export function useExpenseOwners(enabled, me = null) {
  const { accounts } = useMsal()
  const account = accounts[0] ?? null
  const live = enabled && isMsalConfigured && Boolean(account)
  const key = account?.homeAccountId ?? ""
  const [state, setState] = useState(() => {
    const hit = live ? ownersCache.get(key) : undefined
    return hit
      ? { status: "ready", owners: hit }
      : { status: live ? "loading" : "ready", owners: [] }
  })

  useEffect(() => {
    if (!live || ownersCache.has(key)) return undefined
    let alive = true
    ownersCache
      .dedupe(key, (commit) =>
        fetchExpenseOwners(account).then((owners) => {
          commit(owners)
          return owners
        }),
      )
      .then((owners) => alive && setState({ status: "ready", owners }))
      .catch(() => alive && setState({ status: "error", owners: [] }))
    return () => {
      alive = false
    }
  }, [live, account, key])

  const self = account?.username ?? ""
  const name = String(me?.name ?? "").trim() || String(account?.name ?? "").trim()
  const code = String(me?.companyCode ?? "")
    .trim()
    .toUpperCase()
  const company = COMPANIES[code] ? code : ""
  return useMemo(() => ({ ...state, self, name, company }), [state, self, name, company])
}
