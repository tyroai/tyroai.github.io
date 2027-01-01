import { managerFromGraph } from "@/hooks/useMyManager"
import { resolveManager, type Manager } from "@/lib/erpManager"
import { MEMBER_SELECT_BASIC } from "@/lib/directReports"
import { graphGet, STATUS, type MsalAccount, type MsalInstance } from "@/lib/graph"

/**
 * Başkası adına girilen masrafın SAHİBİ (formun "Harcamayı Yapan"ı), Entra'dan (`User.Read.All`,
 * kişi kartının izni; bkz. `buildProfile`) ve onun yöneticisi ("Bağlı Olduğu Kişi"), ERP'den; ERP
 * bilmiyorsa Entra'dan (`lib/erpManager`).
 */

const SELECT = `${MEMBER_SELECT_BASIC},employeeId`
const SCOPES = ["User.Read.All"]

type GraphUser = Record<string, unknown> | null | undefined

/** Formun kişi kutusu `expenseFormData`ın beklediği biçimde: `{ profile }`. */
export type OwnerPerson = {
  profile: {
    name: string
    address: string
    personnel: string
    department: string
    title: string
    manager: Manager | null
  }
}

const text = (v: unknown) => String(v ?? "").trim()

export function ownerPerson(user: GraphUser, manager: Manager | null, email: string): OwnerPerson {
  const address = text(user?.mail || user?.userPrincipalName || email).toLowerCase()
  return {
    profile: {
      name: text(user?.displayName) || address,
      address,
      personnel: text(user?.employeeId),
      department: text(user?.department),
      title: text(user?.jobTitle),
      manager,
    },
  }
}

/** `partial`: yöneticisi sorulamadı, kutusu basılmaz; saklanmaz ki sonraki açılış yeniden sorsun. */
export type OwnerResult = { status: string; person: OwnerPerson | null; partial?: boolean }

/** Sahip + yöneticisi; kişi okunamazsa `person: null` (çağıran adla yetinir). */
export async function fetchExpenseOwner(
  instance: MsalInstance,
  account: MsalAccount,
  email: string,
): Promise<OwnerResult> {
  const id = encodeURIComponent(email)
  const get = (path: string) =>
    graphGet<Record<string, unknown>>(instance, account, { path, scopes: SCOPES })
  // 404 = Entra'da yönetici atanmamış: ERP de bilmiyorsa kutu basılmaz.
  const entra = get(`/users/${id}/manager?$select=${SELECT}`).then((res) =>
    res.status === STATUS.ready ? managerFromGraph(res.data) : null,
  )
  let partial = false
  const [user, manager] = await Promise.all([
    get(`/users/${id}?$select=${SELECT}`),
    resolveManager(instance, account, entra, email).catch(() => {
      partial = true
      return null
    }),
  ])
  if (user.status !== STATUS.ready) return { status: user.status, person: null }
  return { status: STATUS.ready, person: ownerPerson(user.data, manager, email), partial }
}
