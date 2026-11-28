import { call, LeaveServiceError, oboAssertion, serviceAllowedNow } from "@/lib/leaveService"

/**
 * Self Servis görevlisinin MASRAF istemcisi (ADR 0014). Masraf adım adım gider (başlık →
 * kalemler → onay akışı → fişler); başlık kişiye ve masraf numarasına bağlı imzalı bir fiş
 * döndürür, sonraki adımlar onu taşır. Hepsi kullanıcı adına (OBO).
 */

/** Masraf girebileceğim kişilerin ham yetki satırları ve ERP adları. */
export type OwnersBody = { rows: unknown[]; names: Record<string, string> }

/** Yetki satırları görevliden; görevli bu kişide kullanılmıyorsa null (bugünkü yol). */
export async function readOwnersService(): Promise<OwnersBody | null> {
  if (!(await serviceAllowedNow())) return null
  try {
    return (await call("owners")).body as unknown as OwnersBody
  } catch (err) {
    if ((err as LeaveServiceError).kind === "unavailable") return null
    throw err
  }
}

async function post(op: string, input: unknown): Promise<Record<string, unknown>> {
  const obo = await oboAssertion()
  const res = await call(op, {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...(obo ? { "X-Tyro-Obo": obo } : {}),
    },
    body: JSON.stringify(input),
  })
  return res.body as unknown as Record<string, unknown>
}

/** Masraf başlığı: `owner` kişinin kendisi ya da ona yetki devretmiş biri (görevli denetler). */
export async function createExpenseHeader(input: {
  owner: string
  company: string
  title: string
}): Promise<{ number: string | null; ticket: string | null }> {
  const body = await post("expense-header", input)
  return { number: (body.number as string) ?? null, ticket: (body.ticket as string) ?? null }
}

/** Kalem, onay akışı ya da fiş — başlığın fişiyle. */
export async function createExpenseStep(
  op: "expense-line" | "expense-workflow" | "expense-file",
  input: Record<string, unknown>,
): Promise<void> {
  await post(op, input)
}
