/**
 * Faturası kesilmiş TAHAKKUK gerçekleşen gidere ikinci kez girmez.
 *
 * Tahakkuk genel muhasebe fişi olarak projeye yazılıyor; fatura gelince
 * tahakkukun ters kaydı çoğu zaman projeye BAĞLANMIYOR, yani tahakkuk ile
 * fatura ikisi birden sayılıp tutar ikiye katlanıyor. Kural dar tutuldu:
 *
 *  1. satır GENEL MUHASEBE tipinde, metninde tahakkuk kökü geçiyor
 *     (ACCRU · TAHAKKUK · TAHAKUK) ve bir KAPATMA kaydı değil (İPTAL ·
 *     KAPAMA · CLOSING · REVERS — onlar tahakkukun ters kaydı),
 *  2. aynı projede, aynı masraf kodunda, işaretiyle AYNI tutarda (±1 USD)
 *     bir FATURA satırı (tedarikçi ya da müşteri) var ve tarihi tahakkuktan
 *     önce değil,
 *  3. tahakkuk kendi ters kaydıyla zaten sıfırlanmamış (aynı kodda eşit ve
 *     ters işaretli bir genel muhasebe satırı varsa ikisi de kalır — toplamları
 *     sıfır, düşürmek ters kaydı tek başına bırakırdı).
 *
 * Her fatura en fazla bir tahakkuku düşürür. Ölçüm ve örnek:
 * docs/features/sefer-takibi.md → "Faturası kesilmiş tahakkuk".
 *
 * ⚠️ İKİ REPO BİRLİKTE: `tyro-project-mcp` → `_drop_billed_accruals`.
 */
import { ACCOUNT_TYPE_CUSTOMER } from "../actualExpenseRollup"

const ACCOUNT_TYPE_LEDGER = 200000000
const ACCOUNT_TYPE_VENDOR = 200000003
const ACCRUAL_TEXT = /ACCRU|TAHAKKUK|TAHAKUK/i
// "İ" i bayrağıyla "i"ye katlanmıyor; iki yazım da açıkça yazılı.
const CLOSING_TEXT = /İPTAL|IPTAL|iptal|KAPAMA|CLOSING|REVERS/i
const TOLERANCE_USD = 1

const s = (r: Record<string, unknown>, k: string) => String(r[k] ?? "").trim()
const usd = (r: Record<string, unknown>) => Number(r.mserp_amountcur_usd) || 0
const day = (r: Record<string, unknown>) => s(r, "mserp_transdate").slice(0, 10)

export function isAccrualRow(r: Record<string, unknown>): boolean {
  const text = s(r, "mserp_description")
  return Number(r.mserp_accounttype) === ACCOUNT_TYPE_LEDGER && ACCRUAL_TEXT.test(text) && !CLOSING_TEXT.test(text)
}

function isInvoiceRow(r: Record<string, unknown>): boolean {
  const t = Number(r.mserp_accounttype)
  return t === ACCOUNT_TYPE_VENDOR || t === ACCOUNT_TYPE_CUSTOMER
}

/** Zenginleştirilmiş satırlardan (`mserp_amountcur_usd` işaretli) faturası
 *  kesilmiş tahakkukları çıkarır; geri kalan satırların sırası korunur. */
export function dropBilledAccruals<T extends Record<string, unknown>>(rows: T[]): T[] {
  const groups = new Map<string, T[]>()
  for (const r of rows) {
    const key = `${s(r, "mserp_projectnum")}|${s(r, "mserp_expenseid")}`
    const g = groups.get(key)
    if (g) g.push(r)
    else groups.set(key, [r])
  }
  const drop = new Set<T>()
  for (const g of groups.values()) {
    const accruals = g.filter(isAccrualRow)
    if (accruals.length === 0) continue
    const ledger = g.filter((r) => Number(r.mserp_accounttype) === ACCOUNT_TYPE_LEDGER)
    const reversed = new Set<T>()
    for (const a of ledger) {
      if (reversed.has(a)) continue
      const back = ledger.find((b) => b !== a && !reversed.has(b) && Math.abs(usd(a) + usd(b)) <= TOLERANCE_USD)
      if (back) {
        reversed.add(a)
        reversed.add(back)
      }
    }
    const used = new Set<T>()
    for (const a of accruals) {
      if (reversed.has(a)) continue
      const inv = g.find(
        (r) =>
          !used.has(r) &&
          isInvoiceRow(r) &&
          Math.abs(usd(r) - usd(a)) <= TOLERANCE_USD &&
          (!day(r) || !day(a) || day(r) >= day(a)),
      )
      if (inv) {
        used.add(inv)
        drop.add(a)
      }
    }
  }
  return drop.size ? rows.filter((r) => !drop.has(r)) : rows
}
