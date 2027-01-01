import { msalInstance } from "@/lib/msal"
import { call, LeaveServiceError, serviceAllowedNow } from "@/lib/leaveService"
import { SelfServiceError } from "@/lib/selfServiceError"


const lower = (v: unknown) =>
  String(v ?? "")
    .trim()
    .toLowerCase()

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

export async function readCelebrationsService(): Promise<unknown[] | null> {
  if (!(await serviceAllowedNow())) return null
  const body = await read("celebrations")
  return body ? ((body.rows as unknown[]) ?? []) : null
}

export async function readTeamDatesService(addresses: string[]): Promise<unknown[] | null> {
  if (!addresses.length || !(await serviceAllowedNow())) return null
  const body = await read(`team-dates?${new URLSearchParams({ addresses: addresses.join(",") })}`)
  return body ? ((body.rows as unknown[]) ?? []) : null
}
