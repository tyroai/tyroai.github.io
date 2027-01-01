import { titleCaseName } from "@/lib/celebrations"
import { MEMBER_SELECT, memberFromGraph } from "@/lib/directReports"
import { graphGet, STATUS, type MsalAccount, type MsalInstance } from "@/lib/graph"
import { call, oboAssertion, serviceAllowedNow, type LeaveServiceError } from "@/lib/leaveService"
import { createSessionCache } from "@/lib/sessionCache"
import { isReport } from "@/lib/teamCircle"

/**
 * Kişinin ekibi (ADR 0018): kimin yönetici, bağlı ya da ekip arkadaşı olduğunu görevli söyler
 * (`circle`: ERP esas, ERP'nin bilmediği kişilerde Entra); adın yazımı, ofis, işe giriş gibi bilgiler aynı adresin Entra kaydından
 * tamamlanır. Entra kaydı bulunamayan kişi ERP'nin adı ve unvanıyla kalır.
 */

type ErpMember = {
  key: string
  personnel: string
  address: string
  upn: string
  name: string
  title: string
  company: string
  relation: string
}
export type TeamPerson = ReturnType<typeof memberFromGraph> & { key: string; relation: string }
/** `source: "none"`: görevli bu oturumda kullanılamıyor → ekip Entra'dan (`useMyTeam`). */
export type ErpTeam = { source: "none" } | { source: "erp"; status: string; people: TeamPerson[] }

const NO_ERP = new Set(["unavailable", "noWorker"])
// Graph `in` süzgeci en çok 15 değer alır.
const IN_LIMIT = 15
const RANK: Record<string, number> = { report: 0, manager: 1, peer: 2 }

const quoted = (list: string[]) => list.map((a) => `'${a.replace(/'/g, "''")}'`).join(",")

/** Adres → dizin kaydı; okunamayan öbek boş kalır (ekip yine çizilir). */
async function directoryOf(
  instance: MsalInstance,
  account: MsalAccount,
  field: "mail" | "userPrincipalName",
  addresses: string[],
) {
  const parts: string[][] = []
  for (let i = 0; i < addresses.length; i += IN_LIMIT) parts.push(addresses.slice(i, i + IN_LIMIT))
  const found = new Map<string, ReturnType<typeof memberFromGraph>>()
  await Promise.all(
    parts.map(async (part) => {
      const filter = encodeURIComponent(`${field} in (${quoted(part)})`)
      const res = await graphGet<{ value?: Record<string, unknown>[] }>(instance, account, {
        path: `/users?$select=${MEMBER_SELECT}&$filter=${filter}`,
        scopes: ["User.Read.All"],
      }).catch(() => null)
      if (res?.status !== STATUS.ready) return
      for (const user of res.data?.value ?? [])
        found.set(String(user[field] ?? "").toLowerCase(), memberFromGraph(user))
    }),
  )
  return found
}

const personOf = (erp: ErpMember, entra?: ReturnType<typeof memberFromGraph>): TeamPerson => ({
  id: entra?.id ?? "",
  name: entra?.name || titleCaseName(erp.name) || erp.address,
  givenName: entra?.givenName ?? "",
  title: entra?.title || erp.title,
  department: entra?.department ?? "",
  office: entra?.office ?? "",
  company: entra?.company || erp.company,
  employeeId: erp.personnel || entra?.employeeId || "",
  employeeType: entra?.employeeType ?? "",
  employeeHireDate: entra?.employeeHireDate ?? "",
  address: erp.address,
  upn: entra?.upn || erp.upn,
  key: erp.key,
  relation: erp.relation,
})

export async function fetchErpTeam(instance: MsalInstance, account: MsalAccount): Promise<ErpTeam> {
  if (!(await serviceAllowedNow())) return { source: "none" }
  let members: ErpMember[]
  try {
    const obo = await oboAssertion()
    if (!obo) return { source: "none" }
    const { body } = await call("circle", { headers: { "X-Tyro-Obo": obo } })
    members = (body as { people?: ErpMember[] }).people ?? []
  } catch (err) {
    // ERP geç kaldı ya da düştü: Entra'daki eski ekip gösterilmez, ekran "okunamadı" der.
    return NO_ERP.has((err as LeaveServiceError).kind)
      ? { source: "none" }
      : { source: "erp", status: STATUS.error, people: [] }
  }
  const addresses = members.map((m) => m.address)
  const byMail = await directoryOf(instance, account, "mail", addresses)
  const rest = members.filter((m) => !byMail.has(m.address)).map((m) => m.upn)
  const byUpn = await directoryOf(instance, account, "userPrincipalName", rest)
  const people = members
    .map((m) => personOf(m, byMail.get(m.address) ?? byUpn.get(m.upn)))
    .sort(
      (a, b) =>
        (RANK[a.relation] ?? 2) - (RANK[b.relation] ?? 2) || a.name.localeCompare(b.name, "tr"),
    )
  return { source: "erp", status: STATUS.ready, people }
}

// homeAccountId → ekip. Başkalarının adı ve sicili: yalnız bellekte, çıkışta düşer.
const cache = createSessionCache({ name: "erpTeam" })
// Bir yerde okunan ekip (ör. Ekibim'in "Tekrar dene"si) aynı ekibi gösteren her yeri tazeler.
const listeners = new Set<() => void>()
let version = 0
export const subscribeErpTeam = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
export const erpTeamVersion = () => version

export const cachedErpTeam = (key: string) => (cache.get(key) as ErpTeam | undefined) ?? null

/** Tek istek, paylaşılan söz; okunamayan ekip saklanmaz, sonraki açılış yeniden sorar. */
export function loadErpTeam(
  instance: MsalInstance,
  account: MsalAccount & { homeAccountId: string },
): Promise<ErpTeam> {
  const key = account.homeAccountId
  const hit = cachedErpTeam(key)
  if (hit) return Promise.resolve(hit)
  return cache.dedupe(key, (commit: (v: ErpTeam) => boolean) =>
    fetchErpTeam(instance, account).then((team) => {
      const known = team.source === "none" || team.status === STATUS.ready
      if (known && commit(team)) {
        version += 1
        for (const listener of listeners) listener()
      }
      return team
    }),
  )
}

/** Bana bağlılar ERP'den; `null`: ERP bilmiyor, çağıran Entra'ya bakar. */
export async function loadErpReports(
  instance: MsalInstance,
  account: MsalAccount & { homeAccountId: string },
): Promise<TeamPerson[] | null> {
  const team = await loadErpTeam(instance, account)
  return team.source === "erp" ? team.people.filter(isReport) : null
}
