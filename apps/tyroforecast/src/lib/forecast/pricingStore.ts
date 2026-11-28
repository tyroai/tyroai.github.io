// ════════════════════════════════════════════════════════════════════════════
// pricingStore — Fiyat Yönetimi veri katmanı (localStorage)
// ────────────────────────────────────────────────────────────────────────────
// Fiyat tanımı (master) + maliyet satırı (detail) CRUD. Tümü localStorage'da
// tutulur (tyroforecast_pricing_v1). İleride Dataverse'e taşınırken sadece bu
// dosyanın içi değişir — PricingPage.tsx bu fonksiyonları çağırmaya devam eder.
// ════════════════════════════════════════════════════════════════════════════

export const PRICING_KEY = 'tyroforecast_pricing_v1'

export const DEFAULT_COST_TYPES = [
  'Ürün Teslimatı',
  'Gümrük Masrafları',
  'Mali Cost',
  'Marj',
  'Nakliye',
  'Sigorta',
  'Depolama',
  'Komisyon',
]

export const CURRENCIES = ['USD', 'EUR', 'TRY', 'CNY']

export type CostLine = {
  id: string
  costType: string
  amount: number
  currency: string
  active: boolean
}

export type PriceSheet = {
  id: string
  traderCode: string
  traderName: string
  description: string
  priceDate: string
  productCode: string
  productName: string
  lines: CostLine[]
  createdAt: number
  updatedAt: number
}

export type PricingStore = {
  version: 1
  sheets: PriceSheet[]
  costTypes: string[]
}

function emptyStore(): PricingStore {
  return { version: 1, sheets: [], costTypes: [...DEFAULT_COST_TYPES] }
}

export function readStore(): PricingStore {
  try {
    const raw = localStorage.getItem(PRICING_KEY)
    if (!raw) return emptyStore()
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.sheets)) return emptyStore()
    return {
      version: 1,
      sheets: parsed.sheets,
      costTypes: Array.isArray(parsed.costTypes) && parsed.costTypes.length > 0
        ? parsed.costTypes
        : [...DEFAULT_COST_TYPES],
    }
  } catch {
    return emptyStore()
  }
}

export function writeStore(store: PricingStore): boolean {
  try {
    localStorage.setItem(PRICING_KEY, JSON.stringify(store))
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('tyroforecast:pricing-changed'))
    }
    return true
  } catch (e) {
    console.warn('[pricingStore] write failed', e)
    return false
  }
}

export function clearStore(): void {
  try {
    localStorage.removeItem(PRICING_KEY)
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('tyroforecast:pricing-changed'))
    }
  } catch { /* noop */ }
}

function newId(): string {
  return crypto.randomUUID()
}

export type NewSheetInput = {
  traderCode: string
  traderName: string
  description: string
  priceDate: string
  productCode: string
  productName: string
}

export function addSheet(store: PricingStore, input: NewSheetInput): PricingStore {
  const now = Date.now()
  const sheet: PriceSheet = {
    id: newId(),
    traderCode: input.traderCode,
    traderName: input.traderName,
    description: input.description,
    priceDate: input.priceDate,
    productCode: input.productCode,
    productName: input.productName,
    lines: [],
    createdAt: now,
    updatedAt: now,
  }
  return { ...store, sheets: [sheet, ...store.sheets] }
}

export function deleteSheet(store: PricingStore, sheetId: string): PricingStore {
  return { ...store, sheets: store.sheets.filter((s) => s.id !== sheetId) }
}

export function addLine(store: PricingStore, sheetId: string): PricingStore {
  const line: CostLine = {
    id: newId(),
    costType: '',
    amount: 0,
    currency: CURRENCIES[0],
    active: true,
  }
  return {
    ...store,
    sheets: store.sheets.map((s) =>
      s.id === sheetId ? { ...s, lines: [...s.lines, line], updatedAt: Date.now() } : s),
  }
}

export function updateLine(
  store: PricingStore,
  sheetId: string,
  lineId: string,
  patch: Partial<Pick<CostLine, 'costType' | 'amount' | 'currency' | 'active'>>,
): PricingStore {
  return {
    ...store,
    sheets: store.sheets.map((s) => {
      if (s.id !== sheetId) return s
      return {
        ...s,
        lines: s.lines.map((l) => (l.id === lineId ? { ...l, ...patch } : l)),
        updatedAt: Date.now(),
      }
    }),
  }
}

export function deleteLine(store: PricingStore, sheetId: string, lineId: string): PricingStore {
  return {
    ...store,
    sheets: store.sheets.map((s) =>
      s.id === sheetId
        ? { ...s, lines: s.lines.filter((l) => l.id !== lineId), updatedAt: Date.now() }
        : s),
  }
}

export function updateSheetMeta(
  store: PricingStore,
  sheetId: string,
  patch: Partial<Pick<PriceSheet, 'traderCode' | 'traderName' | 'description' | 'priceDate' | 'productCode' | 'productName'>>,
): PricingStore {
  return {
    ...store,
    sheets: store.sheets.map((s) =>
      s.id === sheetId ? { ...s, ...patch, updatedAt: Date.now() } : s),
  }
}

export function addCostType(store: PricingStore, costType: string): PricingStore {
  const trimmed = costType.trim()
  if (!trimmed || store.costTypes.includes(trimmed)) return store
  return { ...store, costTypes: [...store.costTypes, trimmed] }
}

export type SheetTotal = { currency: string; amount: number }

export function computeSheetTotals(sheet: PriceSheet): SheetTotal[] {
  const byCurrency = new Map<string, number>()
  for (const line of sheet.lines) {
    if (!line.active) continue
    byCurrency.set(line.currency, (byCurrency.get(line.currency) || 0) + line.amount)
  }
  return [...byCurrency.entries()].map(([currency, amount]) => ({ currency, amount }))
}
