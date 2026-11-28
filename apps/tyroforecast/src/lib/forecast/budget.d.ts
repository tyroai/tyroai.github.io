// budget.js tip bildirimleri (repo deseni: .d.ts sidecar)

export type BudgetMarket = 'ic' | 'ihr'

export const BUDGET_MARKET_VALUE: { ic: number; ihr: number }
export const BUDGET_MARKET_LABEL: { ic: string; ihr: string }
export function marketKeyOfValue(v: unknown): BudgetMarket | null

/** [kolon adı, ay no, Türkçe ad] — Temmuz'dan Haziran'a */
export const BUDGET_MONTHS: Array<[string, number, string]>

export function fiscalYearOfMonth(monthKey: string): string
export function fiscalYearStart(fy: string): number
export function fiscalYearMonthKeys(fy: string): string[]
export function currentFiscalYear(now?: Date): string
export function shiftFiscalYear(fy: string, n: number): string
export function budgetRecordName(fy: string, itemCode: string, market: BudgetMarket): string
export function marketOfCustGroup(group: string | null | undefined): BudgetMarket | null

/** Bütçe kaydı — uygulama içi biçim (tons: Temmuz…Haziran, null = girilmedi) */
export type BudgetRecord = {
  id?: string
  fiscalYear: string
  itemCode: string
  itemName: string
  itemGroup: string
  market: BudgetMarket
  tons: Array<number | null>
}

export type BudgetCell = { ic: number | null; ihr: number | null }
export type BudgetIndex = {
  size: number
  get(pid: string, monthKey: string): BudgetCell | null
}
export function buildBudgetIndex(records: Array<Pick<BudgetRecord, 'itemCode' | 'market' | 'fiscalYear' | 'tons'>>): BudgetIndex
