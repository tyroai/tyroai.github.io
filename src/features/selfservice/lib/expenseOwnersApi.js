import { aliasesOf } from "@/lib/selfServiceApi"
import { readOwnersService } from "@/lib/expenseService"
import { ownersFromDelegations, titleCaseName } from "@/features/selfservice/lib/expenseOwners"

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
