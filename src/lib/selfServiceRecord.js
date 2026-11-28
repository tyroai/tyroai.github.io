import { dropMirrorAdvances } from "@/lib/advanceSource"
import { readRecordService } from "@/lib/leaveService"
import { recIdOf } from "@/lib/selfServiceLeaveFlow"
import { toAdvance, toExpenses, toLeave } from "@/lib/selfServiceModel"
import { splitLeaves } from "@/lib/selfServiceSanity"

/** Tür → tam verideki liste. Temsilci atamaları ayrıntı penceresinde açılmıyor. */
export const RECORD_LIST = { leave: "leaves", expense: "expenses", advance: "advances" }

/**
 * Tek kaydın güncel hâli, tam okumanın çeviricileriyle (aynı biçim, listedekinin yerine konur).
 * Kayıt artık yoksa ya da tutarsız görünüyorsa (izinde `splitLeaves`) null: listedeki kalır.
 */
export async function fetchSelfServiceRecord(kind, key) {
  if (!RECORD_LIST[kind] || !key) return null
  const { body, flows } = await readRecordService(kind, String(key))
  if (kind === "leave") {
    const rows = body.leaves?.rows ?? []
    return splitLeaves(rows.map((r) => toLeave(r, flows.get(recIdOf(r.id)) ?? null))).ok[0] ?? null
  }
  if (kind === "expense")
    return toExpenses(body.expenses?.rows ?? [], body.expenseHeaders?.headers ?? {})[0] ?? null
  return dropMirrorAdvances(body.advances?.rows ?? []).map(toAdvance)[0] ?? null
}

/**
 * Tam verinin kopyası, `kind` listesindeki aynı kimlikli kayıt `fresh` ile değişmiş. Liste yoksa
 * ya da kayıt listede değilse null (yeni kayıt gözcünün işi; burada liste büyümez).
 */
export function replaceRecord(data, kind, fresh) {
  const name = RECORD_LIST[kind]
  const list = name ? data?.[name] : null
  if (!Array.isArray(list) || !fresh) return null
  const at = list.findIndex((r) => r.id === fresh.id)
  if (at < 0) return null
  const next = list.slice()
  next[at] = fresh
  return { ...data, [name]: next }
}
