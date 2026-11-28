import { msalInstance } from "@/lib/msal"
import { call, LeaveServiceError, serviceAllowedNow } from "@/lib/leaveService"
import { SelfServiceError } from "@/lib/selfServiceError"

/**
 * Self Servis görevlisinin İK görünümü istemcisi (ADR 0014): kişinin kendi şirketi ve ekibin
 * kutlama tarihleri. `null`: görevli bu kişide kullanılmıyor — çağıran bugünkü yola döner.
 */

const lower = (v: unknown) =>
  String(v ?? "")
    .trim()
    .toLowerCase()

/** Oturum sahibinin adresleri (UPN ve e-posta). */
function myAliases(): Set<string> {
  const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
  const claims = (account?.idTokenClaims ?? {}) as { email?: unknown }
  return new Set([account?.username, claims.email].map(lower).filter(Boolean))
}

async function read(path: string, headers: Record<string, string> = {}) {
  try {
    return (await call(path, { headers })).body as unknown as Record<string, unknown>
  } catch (err) {
    const e = err as LeaveServiceError
    if (e.kind === "unavailable") return null
    throw new SelfServiceError(
      e.kind === "denied" ? "denied" : "error",
      `görevli · ${e.code ?? e.kind}`,
    )
  }
}

/**
 * Kişinin şirket satırları — yalnız istenen adresler oturum sahibinin kendi adresleriyse (görevli
 * hep oturum sahibininkini döndürür; sohbet formunda başka biri varsa bugünkü yol).
 */
export async function readCompanyService(
  addresses: string[] = [],
): Promise<{ personnel: string; rows: unknown[] } | null> {
  const mine = myAliases()
  if (addresses.some((a) => !mine.has(lower(a)))) return null
  if (!(await serviceAllowedNow())) return null
  const body = await read("company")
  return body
    ? { personnel: String(body.personnel ?? ""), rows: (body.rows as unknown[]) ?? [] }
    : null
}

/**
 * Tebrikler'in satırları (bütün şirket, yaklaşan iki hafta; doğum yılı görevlide silinmiş).
 * `null`: görevli bu kişide kullanılmıyor (bugünkü yol).
 */
export async function readCelebrationsService(): Promise<unknown[] | null> {
  if (!(await serviceAllowedNow())) return null
  const body = await read("celebrations")
  return body ? ((body.rows as unknown[]) ?? []) : null
}

/** İstenen adreslerin İK tarih satırları; doğum yılı görevlide silinmiş (şirket içi açık bilgi). */
export async function readTeamDatesService(addresses: string[]): Promise<unknown[] | null> {
  if (!addresses.length || !(await serviceAllowedNow())) return null
  const body = await read(`team-dates?${new URLSearchParams({ addresses: addresses.join(",") })}`)
  return body ? ((body.rows as unknown[]) ?? []) : null
}
