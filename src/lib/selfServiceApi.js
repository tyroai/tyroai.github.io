import { ymd } from "@/lib/leaveDays"
import { readEmploymentService, readLeaveService } from "@/lib/leaveService"
import { dropMirrorAdvances } from "@/lib/advanceSource"
import { toAdvance, toBalance, toExpenses, toLeave } from "@/lib/selfServiceModel"
import { splitLeaves } from "@/lib/selfServiceSanity"
import { recIdOf } from "@/lib/selfServiceLeaveFlow"
import { toDelegations, userIdOf } from "@/lib/selfServiceDelegations"
import { SelfServiceError } from "@/lib/selfServiceError"
import { toEmployment } from "@/lib/selfServiceProfile"

/**
 * Self Servis okumaları — HEPSİ görevliden (`/api/selfservice`, `leaveService.ts`, ADR 0014).
 * Tarayıcı ERP'ye doğrudan gitmez: ERP'nin tablo adları ve ortam adresi pakette ve ağda yok
 * (yalnız görevli bilir). Görevli cevap vermezse sayfa hata koduyla düşer; eski doğrudan yol yok
 * (geri dönüş sürümle: `npm run rollback`).
 */

// Geçmişin üst sınırı (satır): sınıra varılan bölüm `truncated`ta, eksik olduğu ekranda yazılır.
// Görevli de aynı sınırı uygular.
export const HISTORY_TOP = 500

export { SelfServiceError }

/** Kişinin e-posta adları (UPN ve varsa e-posta) — ERP'nin "network alias"ı ikisinden biri. */
export function aliasesOf(account) {
  const out = [account?.username, account?.idTokenClaims?.email]
  return [...new Set(out.filter(Boolean).map((s) => s.trim().toLowerCase()))]
}

/**
 * Sınıra varılmış masraf satırlarından son (en eski) raporu atar: satırları sınırda bölünmüş
 * olabilir, yarım rapor yanlış toplam gösterirdi. Tek rapor kaldıysa dokunmaz.
 */
export function dropPartialReport(rows) {
  const last = rows.at(-1)?.number
  const rest = rows.filter((r) => r.number !== last)
  return rest.length ? rest : rows
}

// Sayfanın ana bölümleri: hepsi yetkisizse kısmi sayfa yerine "erişilemiyor".
const MAIN = ["balance", "leaves", "expenses", "advances"]

/** Görevlinin okuması; görevli yoksa ya da cevap vermediyse hata (doğrudan yol yok). */
async function service(account, params) {
  const srv = await readLeaveService(account, params)
  if (!srv) throw new SelfServiceError("error", "görevli · unavailable")
  if (!srv.ok) throw srv.error
  return srv
}

/**
 * Bütün Self Servis verisi. Personel numarası bulunamazsa `{ worker: null }` (ERP'de kayıt yok).
 * Bir bölüm düşerse öteki bölümler yine gelir: bölüm `null`, `failed` listesinde adı
 * (`expenseStatus`: raporların bir kısmının ya da hepsinin durumu okunamadı). Geçmişi
 * `HISTORY_TOP` sınırına varan bölüm `truncated` listesinde.
 *
 * Yetki de bölüm bölüm: görevlinin rolünde tek tablonun okuma yetkisi eksikse öteki bölümler
 * görünür, o bölümün kodu `denied[ad]`da (ekranda BT'ye iletilecek kod). Ana dört bölümün hiçbiri
 * okunamıyorsa bütün sayfa "erişilemiyor" (ilk yetki hatası fırlatılır).
 */
export async function fetchSelfService(account) {
  const srv = await service(account, { view: "full" })
  const worker = srv.worker
  if (!worker) return { worker: null }
  const failed = []
  const truncated = []
  const denied = {}
  // Düşen her bölümün kodu (yetki dışı hatalar da): ekranda nedeni yazılsın (`StateDetail`).
  const errors = {}
  let firstDenied = null
  const guard = (name, p) =>
    p.catch((err) => {
      if (err?.kind === "denied") {
        denied[name] = err.message
        firstDenied ??= err
      }
      errors[name] = err?.message || "unknown"
      failed.push(name)
      return null
    })
  const rowsOf = (name, res) => {
    if (res?.more) truncated.push(name)
    return res ? res.rows : null
  }

  const uid = userIdOf(worker.alias)
  const [balance, leavePage, expensePage, advancePage, delegationRows] = await Promise.all(
    ["balance", "leaves", "expenses", "advances", "delegations"].map((name) =>
      guard(name, srv.section(name)),
    ),
  )
  if (firstDenied && MAIN.every((name) => failed.includes(name))) throw firstDenied
  const leaves = rowsOf("leaves", leavePage)
  const advanceRows = rowsOf("advances", advancePage)
  const advances = advanceRows ? dropMirrorAdvances(advanceRows) : advanceRows
  let expenseRows = rowsOf("expenses", expensePage)
  if (expensePage?.more) expenseRows = dropPartialReport(expenseRows)

  const numbers = [...new Set((expenseRows ?? []).map((r) => r.number).filter(Boolean))]
  // Masraf durumları ve izinlerin iş akışı sonucu görevlinin aynı cevabında.
  const recOf = (r) => recIdOf(r.id)
  const status = numbers.length
    ? await guard("expenseStatus", srv.section("expenseHeaders"))
    : { headers: {} }
  const flows = srv.flows()
  if (status?.partial) failed.push("expenseStatus")

  // Tutarsız izin (ör. tek güne 50 gün) hesaba katılmaz; köşedeki uyarıda gösterilir.
  const leaveSplit = leaves
    ? splitLeaves(leaves.map((r) => toLeave(r, flows.get(recOf(r)) ?? null)))
    : null
  return {
    worker,
    balance: balance ? toBalance(balance[0]) : null,
    leaves: leaveSplit ? leaveSplit.ok : null,
    suspect: { leaves: leaveSplit?.suspect ?? [] },
    expenses: expenseRows ? toExpenses(expenseRows, status?.headers ?? {}) : null,
    advances: advances ? advances.map(toAdvance) : null,
    delegations: delegationRows ? toDelegations(delegationRows, uid) : null,
    failed,
    truncated,
    denied,
    errors,
  }
}

/**
 * İZİN ÖZETİ — Anasayfa'nın "İzin bakiyem" kartının HAFİF okuması: çalışan + bakiye + bugün ya da
 * sonra biten izinler (+ durumu "None" kalanların iş akışı sonucu). Masraf, avans ve geçmiş
 * okunmaz: kartın sorusu "kalan, onayda, sıradaki". Dönüş tam okumanın biçiminde
 * (`expenses`/`advances` yok); bölüm düşerse `null` + `failed`.
 */
export async function fetchLeaveSummary(account, { now = new Date() } = {}) {
  const srv = await service(account, { view: "summary", from: ymd(now) })
  const worker = srv.worker
  if (!worker) return { worker: null }
  const failed = []
  let firstDenied = null
  const guard = (name, p) =>
    p.catch((err) => {
      if (err?.kind === "denied") firstDenied ??= err
      failed.push(name)
      return null
    })
  const [balance, leavePart] = await Promise.all([
    guard("balance", srv.section("balance")),
    guard("leaves", srv.section("leaves")),
  ])
  if (firstDenied && failed.length === 2) throw firstDenied
  const leaveRows = Array.isArray(leavePart) ? leavePart : (leavePart?.rows ?? null)
  const recOf = (r) => recIdOf(r.id)
  const flows = leaveRows ? srv.flows() : null
  const split = leaveRows
    ? splitLeaves(leaveRows.map((r) => toLeave(r, flows?.get(recOf(r)) ?? null)))
    : null
  return {
    worker,
    balance: balance ? toBalance(balance[0]) : null,
    leaves: split ? split.ok : null,
    failed,
  }
}

/**
 * Kişinin istihdam satırları → `{ start, company, count }` ya da null (`toEmployment`). Profil
 * başlığının hizmet süresi için YALNIZ Graph'ta işe giriş tarihi boşsa sorulur; görevli oturum
 * sahibini kimlik belgesinden bulur (numara gitmez). Görevli yoksa hata.
 */
export async function fetchEmployment() {
  const rows = await readEmploymentService()
  if (!rows) throw new SelfServiceError("error", "görevli · unavailable")
  return toEmployment(rows)
}
