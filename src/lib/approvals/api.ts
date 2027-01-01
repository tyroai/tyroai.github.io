import { APPROVALS } from "@/lib/approvalsPolicy"
import { call, oboAssertion, type LeaveServiceError } from "@/lib/leaveService"
import { mockHistory, mockWorkItems } from "./mock"
import { fromWire, fromWireHistory, toApproval, toHistory } from "./model"
import type {
  ActionInput,
  Approval,
  DocumentSummary,
  History,
  WireHistory,
  WireItem,
} from "./types"

/**
 * Onaylar — tarayıcı tarafı. Kaynak politikadan (`APPROVALS.source`):
 * - "erp": görevli (`api/selfservice`) F&O'nun `TRYAIWorkflow*` entity'lerini OData ile okur ve
 *   işlemi kişinin belgesiyle yazar (`X-Tyro-Obo`); kişi süzgeci görevlide (Email = kişi), cevap
 *   bizim adlarımızla (`WireItem`).
 * - "mock": örnek veri, ERP'ye hiçbir şey gitmez. İşlenen görev oturum boyunca listeden düşer.
 */

type AssignedBody = { rows?: { item: WireItem; summary?: DocumentSummary | null }[] }

const MOCK_LATENCY_MS = 650
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
// Örnekte işlenen görevler (yalnız örnek kimlikler; kişisel veri değil).
const mockDone = new Set<string>()

const mock = (APPROVALS.source as string) === "mock"

/** Kişiye atanmış açık görevler (belge özetiyle). */
export async function readAssigned(): Promise<Approval[]> {
  if (mock) {
    await wait(MOCK_LATENCY_MS)
    return mockWorkItems()
      .filter((x) => !mockDone.has(x.row.WorkItemId))
      .map((x) => toApproval(x.row, x.summary))
  }
  // ERP'de çalışan kaydı bağlı olmayan kişiye iş akışı atanamaz: liste boştur, hata değil.
  const out = await call("approvals").catch((err: LeaveServiceError) => {
    if (err?.kind === "noWorker") return null
    throw err
  })
  if (!out) return []
  return ((out.body as AssignedBody).rows ?? []).map((x) => fromWire(x.item, x.summary ?? null))
}

/** Belgenin iş akışı geçmişi, yeniden eskiye. */
export async function readHistory(correlationId: string): Promise<History> {
  if (mock) {
    await wait(MOCK_LATENCY_MS / 2)
    return { rows: mockHistory(correlationId).map(toHistory), closed: false }
  }
  const { body } = await call(`approvals-history?correlation=${encodeURIComponent(correlationId)}`)
  const out = body as { rows?: WireHistory[]; closed?: boolean }
  return { rows: (out.rows ?? []).map(fromWireHistory), closed: out.closed === true }
}

/** Görev üzerinde işlem; ERP'nin sonuç cümlesini döndürür. Hata `LeaveServiceError`. */
export async function actOn(input: ActionInput): Promise<string> {
  if (mock) {
    await wait(MOCK_LATENCY_MS)
    mockDone.add(input.WorkItemId)
    return `${input.Action}: ${input.WorkItemId}`
  }
  const obo = await oboAssertion()
  const { body } = await call("approvals-act", {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...(obo ? { "X-Tyro-Obo": obo } : {}),
    },
    body: JSON.stringify(input),
  })
  return String((body as { result?: string }).result ?? "")
}

export const approvalsAreMock = mock
