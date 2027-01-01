import { ErpWriteError, isSessionLost } from "@/features/selfservice/lib/erpWrite"
import { v2 } from "@/features/selfservice/v2/lib/v2Api"
import {
  find,
  freshLines,
  gone,
  guardedCreate,
  settled,
  settleGone,
  settleUpdate,
} from "@/features/selfservice/v2/lib/v2Recover"
import type { LeaveServiceError } from "@/lib/leaveService"


type Created = { id: string | null; record: Record<string, unknown> | null }
export type EditTarget =
  { kind: "advance"; number: string } | { kind: "expense"; number: string; lines: number[] } | null
export const V2_DRAFTS_EVENT = "tyro:v2-drafts"
const str = (v: unknown) => String(v ?? "")
const STEPS = new Set(["expense-header", "expense-line", "expense-file"])
const used = new WeakMap<object, number>()
const retried = new WeakSet<object>()
const lines = new WeakMap<object, number[]>()
const linesOf = (t: { lines: number[] }) => lines.get(t) ?? t.lines
const refreshDrafts = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(V2_DRAFTS_EVENT))
}

async function write(
  kind: string,
  r: Record<string, unknown>,
  target: EditTarget,
  submit: boolean,
): Promise<Created> {
  if (kind === "leave") {
    const input = {
      type: str(r.type),
      start: str(r.start),
      end: str(r.end),
      ...(r.half ? { half: str(r.half) } : {}),
    }
    const fp = `leave|${input.type}|${input.start}|${input.end}|${str(r.half)}`
    const id = (await guardedCreate(
      fp,
      "l",
      find.leave(input),
      async () => (await v2.leave(input)).id ?? null,
      submit,
    )) as number | null
    if (submit && id != null)
      await settleGone(() => v2.submit({ kind: "leave", id }), gone.leave(id))
    settled(fp)
    return { id: null, record: { id } }
  }
  if (kind === "advance") {
    const input = {
      date: str(r.date),
      amount: Number(r.amount),
      currency: str(r.currency),
      purpose: str(r.purpose),
      destination: str(r.destination),
      company: str(r.targetCompany),
      payment: Number(r.paymentMode),
      undocumented: Number(r.undocumented),
    }
    const fp = `advance|${Object.values(input).join("|")}`
    let number: string | null = target?.kind === "advance" ? target.number : null
    if (number) await settleUpdate(() => v2.updateAdvance({ ...input, number }))
    else
      number =
        str(
          await guardedCreate(
            fp,
            "a",
            find.advance(input),
            async () => (await v2.advance(input)).number,
            submit,
          ),
        ) || null
    if (submit && number) {
      const n = number
      await settleGone(() => v2.submit({ kind: "advance", number: n }), gone.advance(n))
    }
    settled(fp)
    return { id: null, record: { number } }
  }
  if (kind === "expense-header" && target?.kind === "expense") {
    used.set(target, 0)
    if (retried.has(target)) {
      const fresh = await freshLines(target.number)
      if (fresh) lines.set(target, fresh)
      retried.delete(target)
    }
    await settleUpdate(() =>
      v2.updateExpense({
        number: target.number,
        title: str(r.explanation),
        company: str(r.targetCompany),
      }),
    )
    return { id: null, record: { number: target.number } }
  }
  if (kind === "expense-header") {
    const input = { owner: str(r.email), company: str(r.targetCompany), title: str(r.explanation) }
    const number = str(
      await guardedCreate(
        `expense|${input.owner}|${input.company}|${input.title}`,
        "e",
        find.expense(input),
        async () => (await v2.expense(input)).number,
      ),
    )
    return { id: null, record: number ? { number } : null }
  }
  if (kind === "expense-line") {
    const fields = {
      costType: r.costType,
      date: r.date,
      amount: r.amount,
      currency: r.currency,
      receipt: r.receipt,
      location: r.locationValue,
      note: r.explanation,
      firm: r.firm,
      people: r.people,
      ...(r.costCenter ? { costCenter: str(r.costCenter) } : {}),
      ...(r.department ? { department: str(r.department) } : {}),
    }
    const n = target?.kind === "expense" ? (used.get(target) ?? 0) : 0
    const id = target?.kind === "expense" ? linesOf(target)[n] : undefined
    if (id != null) {
      used.set(target!, n + 1)
      await settleUpdate(() => v2.updateLine({ ...fields, id }))
    } else {
      const number = str(r.number)
      const key = { number, date: r.date, amount: r.amount }
      await guardedCreate(
        `line|${number}|${str(r.date)}|${str(r.amount)}|${str(r.receipt)}|${str(r.costType)}`,
        "x",
        find.line(key),
        async () => (await v2.line({ ...fields, number })).id ?? null,
      )
    }
    return { id: null, record: null }
  }
  if (kind === "expense-workflow") {
    const number = str(r.number)
    if (target?.kind === "expense")
      for (const id of linesOf(target).slice(used.get(target) ?? 0))
        await settleGone(() => v2.deleteLine(id), gone.line(target.number, id))
    if (submit) await settleGone(() => v2.submit({ kind: "expense", number }), gone.expense(number))
    return { id: null, record: null }
  }
  if (kind === "expense-file") {
    await settleUpdate(() =>
      v2.file({
        number: str(r.number),
        stem: r.fileName,
        ext: r.fileType,
        kind: r.fileKind,
        base64: r.base64,
      }),
    )
    return { id: null, record: null }
  }
  throw new ErpWriteError("error", `bilinmeyen adım: ${kind}`)
}

export async function createViaServiceV2(
  kind: string,
  record: Record<string, unknown>,
  target: EditTarget = null,
  submit = false,
): Promise<Created> {
  try {
    const out = await write(kind, record, target, submit)
    if (!STEPS.has(kind)) refreshDrafts()
    return out
  } catch (err) {
    refreshDrafts()
    if (target) retried.add(target)
    if (err instanceof ErpWriteError) throw err
    const e = err as LeaveServiceError
    const known = ["rejected", "network", "unknown", "busy"].includes(e?.kind)
    const dimension = /\bdimension\b/.test(e?.code ?? "")
    const refused = e?.kind === "denied" && !/\bobo\b/.test(e?.code ?? "")
    const out = new ErpWriteError(
      isSessionLost(e)
        ? "auth"
        : dimension
          ? "rejected"
          : refused
            ? "refused"
            : known
              ? e.kind
              : "error",
      e?.message || "error",
    )
    ;(out as { code: string | null }).code =
      e?.kind === "unavailable" ? "görevli · unavailable" : (e?.code ?? null)
    if (e?.retryAfterMs) (out as { retryAfterMs?: number }).retryAfterMs = e.retryAfterMs
    throw out
  }
}
