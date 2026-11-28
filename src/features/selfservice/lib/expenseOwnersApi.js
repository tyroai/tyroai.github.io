import { aliasesOf } from "@/lib/selfServiceApi"
import { readOwnersService } from "@/lib/expenseService"
import { ownersFromDelegations, titleCaseName } from "@/features/selfservice/lib/expenseOwners"

/**
 * Kişinin masraf girebileceği öteki kişiler — görevliden (yalnız kişinin kendi adreslerine
 * devredilmiş yetkiler; tarayıcı ERP'ye gitmez). Adlar ERP'nin çalışan tablosundan, görevli
 * getirir. Görevli yoksa ya da okuyamadıysa hata fırlar (çağıran "yalnız kendim" kipine düşer).
 */
export async function fetchExpenseOwners(account) {
  const self = aliasesOf(account)
  if (!self.length) return []
  const srv = await readOwnersService()
  if (!srv) throw new Error("görevli · unavailable")
  const names = Object.fromEntries(
    Object.entries(srv.names ?? {}).map(([k, v]) => [k, titleCaseName(v)]),
  )
  return ownersFromDelegations(srv.rows, { self, names })
}
