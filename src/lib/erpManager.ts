import { managerFromGraph } from "@/hooks/useMyManager"
import { titleCaseName } from "@/lib/celebrations"
import { MEMBER_SELECT_BASIC } from "@/lib/directReports"
import { graphGet, STATUS, type MsalAccount, type MsalInstance } from "@/lib/graph"
import { call, serviceAllowedNow, type LeaveServiceError } from "@/lib/leaveService"

/**
 * Bağlı olunan kişi ERP'den (Entra'daki yönetici geç güncelleniyor); adının yazımı, bölümü ve
 * unvanı o kişinin Entra kaydından. Entra'nın yöneticisi yalnız ERP'de yönetici tanımlı değilse ya
 * da ERP bu kişide hiç sorulamıyorsa yazılır. ERP geç kalır ya da hata verirse isim yazılmaz:
 * işten ayrılmış birini göstermektense satır boş kalır.
 */

export type Manager = NonNullable<ReturnType<typeof managerFromGraph>>
type ErpManager = { name: string; email: string; personnel: string; title: string }

const LOOKUP_MS = 20_000
// Görevli kapalı ya da kişinin ERP çalışan kaydı yok: geçici değil, sorulacak ERP yok.
const NO_ERP = new Set(["unavailable", "noWorker"])
const SELECT = `${MEMBER_SELECT_BASIC},employeeId`

/** Görevliden; `email` yalnız adına masraf girilebilen kişi. ERP'de yönetici yoksa null. */
async function readErpManager(email = ""): Promise<ErpManager | null> {
  if (!(await serviceAllowedNow())) return null
  const query = email ? `?${new URLSearchParams({ email })}` : ""
  try {
    const { body } = await call(`manager${query}`)
    const manager = (body as { manager?: ErpManager | null }).manager
    return manager?.email ? manager : null
  } catch (err) {
    if (NO_ERP.has((err as LeaveServiceError).kind)) return null
    throw err
  }
}

const late = () =>
  new Promise<never>((_, reject) => setTimeout(() => reject(new Error("late")), LOOKUP_MS))

const complete = (person: Manager, erp: ErpManager): Manager => ({
  ...person,
  title: person.title || erp.title || null,
  personnel: person.personnel || erp.personnel || null,
})

/** `graph`: Entra'nın yöneticisi (yoksa null). ERP cevap vermediyse hata fırlatır. */
export async function resolveManager(
  instance: MsalInstance,
  account: MsalAccount,
  graph: Promise<Manager | null>,
  email = "",
): Promise<Manager | null> {
  const [erp, entra] = await Promise.all([Promise.race([readErpManager(email), late()]), graph])
  if (!erp) return entra
  if (entra && entra.address === erp.email) return complete(entra, erp)
  const res = await graphGet<Record<string, unknown>>(instance, account, {
    path: `/users/${encodeURIComponent(erp.email)}?$select=${SELECT}`,
    scopes: ["User.Read.All"],
  }).catch(() => null)
  const found = res?.status === STATUS.ready ? managerFromGraph(res.data) : null
  return complete(
    found ?? {
      name: titleCaseName(erp.name),
      title: null,
      address: erp.email,
      personnel: null,
      department: null,
    },
    erp,
  )
}
