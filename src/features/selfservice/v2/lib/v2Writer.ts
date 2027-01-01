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

/**
 * v2 yazıcısı: formun yazım adımları (`erpSubmit.js` › SETS) → v2 görevlisi (yeni ERP entity'leri).
 * Kayıt TASLAK açılır. Formun iki düğmesi var (izin, avans, masraf): Kaydet taslak bırakır, Onaya
 * gönder (`submit`) taslağı yazdıktan sonra onaya da yollar. Taslak sonradan listedeki satırın
 * "Onaya gönder"iyle de gider. Dönüş `createViaService` ile aynı biçim. ERP zaman aşımında yazım
 * önce listeye bakar, kaydı çoklamaz (`v2Recover.ts`).
 */

type Created = { id: string | null; record: Record<string, unknown> | null }
/** Düzenlenen taslak (Düzenle ile açılan form): yazım yeni kayıt açmaz, bunu günceller. */
export type EditTarget =
  { kind: "advance"; number: string } | { kind: "expense"; number: string; lines: number[] } | null
export const V2_DRAFTS_EVENT = "tyro:v2-drafts"
const str = (v: unknown) => String(v ?? "")
// Ardından başka adım gelen yazımlar: liste yalnız son adımdan (`expense-workflow`) sonra tazelenir.
const STEPS = new Set(["expense-header", "expense-line", "expense-file"])
// Düzenlenen masrafta kaç eski kalemin yerinde güncellendiği (kaydetme başına, başlık adımı sıfırlar).
const used = new WeakMap<object, number>()
// Önceki kaydetmesi yarıda kalan düzenleme: kalem kimlikleri ERP'den tazelenir (`lines`).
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
    // "Onaya gönder"le basıldıysa taslak yazıldıktan sonra onaya da gider; Kaydet taslak bırakır.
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
    // "Onaya gönder"le basıldıysa taslak yazıldıktan sonra onaya da gider; Kaydet taslak bırakır.
    if (submit && number) {
      const n = number
      await settleGone(() => v2.submit({ kind: "advance", number: n }), gone.advance(n))
    }
    settled(fp)
    return { id: null, record: { number } }
  }
  if (kind === "expense-header" && target?.kind === "expense") {
    // Başlık yerinde; kalemler de sırayla yerinde güncellenir (yeni yazıp eskiyi silmek, ERP zaman
    // aşımında yarıda kalınca kalemleri çokluyordu). Her kaydetme baştan sayar: tekrar denemek güvenli.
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
    // Düzenlemede sıradaki eski kalem yerinde güncellenir; eski kalem kalmadıysa yenisi eklenir.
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
  // Düzenlemede formdan çıkarılan (güncellenmeyen) eski kalemler burada silinir; "Onaya gönder"le
  // basıldıysa taslak onaya da gider.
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
    // Taslaklarım listesi yenilensin (`useV2Drafts`): masrafta başlık ve kalemlerden sonra değil,
    // son adımda bir kez (her adımda tazelemek bir kayıtta listeyi 3+ kez okuyordu).
    if (!STEPS.has(kind)) refreshDrafts()
    return out
  } catch (err) {
    // Yarıda kalan masraf (başlık yazıldı, kalem düştü) listede görünsün.
    refreshDrafts()
    if (target) retried.add(target)
    if (err instanceof ErpWriteError) throw err
    const e = err as LeaveServiceError
    // Yoğunluk (429): istek ERP'ye hiç gitmedi; form kaç saniye sonra yeniden gönderileceğini söyler.
    const known = ["rejected", "network", "unknown", "busy"].includes(e?.kind)
    // Boyut eksik (`v2-dimension`): görevli bilerek reddetti, hiçbir şey yazılmadı; ileti ne yapılacağını söyler.
    const dimension = /\bdimension\b/.test(e?.code ?? "")
    // ERP'nin yetki reddi (ör. alan yazma izni yok): hiçbir şey yazılmadı. "denied" değil "refused":
    // "denied" formu kendiliğinden TYRO'ya devreder (`sendErp` › fallback), taslak yolunda devir yok.
    // Kişi belgesi (OBO) alınamadıysa ERP'ye gidilmedi: o genel hata olarak kalır.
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
