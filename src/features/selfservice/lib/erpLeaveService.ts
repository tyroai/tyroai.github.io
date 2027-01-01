import { ErpWriteError, isSessionLost } from "@/features/selfservice/lib/erpWrite"
import { createExpenseHeader, createExpenseStep } from "@/lib/expenseService"
import { createAdvance, createLeave, LeaveServiceError } from "@/lib/leaveService"

// Yazım adımları (`erpSubmit.js` › `SETS`): görevlinin uçları. ERP tablo adları yalnız görevlide.
const STEP = new Set(["expense-line", "expense-workflow", "expense-file"] as const)
type Step = "expense-line" | "expense-workflow" | "expense-file"

type Created = { id: string | null; record: Record<string, unknown> | null }

const str = (v: unknown) => String(v ?? "")
// Görevlinin açtığı masraf başlıklarının fişleri (masraf no → fiş): sonraki adımlar bunu taşır.
const tickets = new Map<string, string>()

/** Kaydın görevliye giden alanları; ötekileri (adres, şirket bölümü, onay akışı) görevli kurar. */
async function viaService(kind: string, record: Record<string, unknown>): Promise<Created> {
  if (kind === "leave") {
    await createLeave({
      type: str(record.type),
      start: str(record.start),
      end: str(record.end),
      ...(record.half ? { half: str(record.half) } : {}),
    })
    return { id: null, record: null }
  }
  if (kind === "advance") {
    const { number } = await createAdvance({
      date: str(record.date),
      amount: Number(record.amount),
      currency: str(record.currency),
      purpose: str(record.purpose),
      destination: str(record.destination),
      company: str(record.targetCompany),
      payment: Number(record.paymentMode),
      undocumented: Number(record.undocumented),
    })
    return { id: null, record: { number: number } }
  }
  if (kind === "expense-header") {
    const { number, ticket } = await createExpenseHeader({
      owner: str(record.email),
      company: str(record.targetCompany),
      title: str(record.explanation),
    })
    if (number && ticket) tickets.set(number, ticket)
    return { id: null, record: number ? { number: number } : null }
  }
  if (!STEP.has(kind as Step)) throw new ErpWriteError("error", `bilinmeyen adım: ${kind}`)
  const number = str(record.number)
  const ticket = tickets.get(number) ?? ""
  // Fiş görevlinin açtığı başlıktan gelir; yoksa kalem yazılamaz (görevli reddederdi).
  if (!ticket) throw new ErpWriteError("error", "görevli · ticket")
  const op = kind as Step
  const input =
    op === "expense-line"
      ? {
          costType: record.costType,
          date: record.date,
          amount: record.amount,
          currency: record.currency,
          receipt: record.receipt,
          location: record.locationValue,
          note: record.explanation,
          firm: record.firm,
          people: record.people,
        }
      : op === "expense-file"
        ? {
            stem: record.fileName,
            ext: record.fileType,
            kind: record.fileKind,
            base64: record.base64,
          }
        : {}
  await createExpenseStep(op, { number, ticket, ...input })
  return { id: null, record: null }
}

/**
 * İzin, iş avansı ve masraf talebinin yazıcısı — HEPSİ görevliden (`useErpDirect`, `erpSubmit.js`).
 * Görevli kaydı kişinin kimliğiyle kurar ve kullanıcı adına yazar (OBO); tarayıcı ERP'ye
 * doğrudan yazmaz. `kind`: adımın adı (`erpSubmit.js` › `SETS`). Görevli yoksa hata.
 *
 * Görevlinin "yetki yok"u TYRO'ya devredilmez (`kind: "error"`): sorun görünsün.
 */
export async function createViaService(
  kind: string,
  record: Record<string, unknown>,
): Promise<Created> {
  try {
    return await viaService(kind, record)
  } catch (err) {
    if (err instanceof ErpWriteError) throw err
    const e = err as LeaveServiceError
    const known = ["rejected", "network", "unknown"].includes(e?.kind)
    const out = new ErpWriteError(
      isSessionLost(e) ? "auth" : known ? e.kind : "error",
      e?.message || "error",
    )
    ;(out as { code: string | null }).code =
      e?.kind === "unavailable" ? "görevli · unavailable" : (e?.code ?? null)
    throw out
  }
}
