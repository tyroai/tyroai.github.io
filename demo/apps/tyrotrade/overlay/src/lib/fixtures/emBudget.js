/**
 * DEMO: EM'in aylık rakamlarının tek kaynağı. Yönetim P&L'i, Power BI özeti ve ERP bütçe satırları aynı ayın
 * bütçesini buradan okur: biri diğerinden ancak daha ayrıntılı olabilir, başka bir rakam söyleyemez.
 */
import { BUDGET_SEGMENTS, PNL_SEGMENTS } from "./world"

/* ── Tohumlu rastgele (mulberry32) ── */
export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Metinden 32 bit tohum. Math.imul şart: düz çarpım 2^53'ü aşınca son karakterler (ay) kayboluyor. */
export const seedOf = (text) => {
  let h = 7
  for (const c of text) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0
  return h >>> 0
}

const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d

/** Segmentin ton başına bedeli: bütçesi olmayan masalar ortalama bir ham maddeyle hesaplanır. */
const PRICE = Object.fromEntries(PNL_SEGMENTS.map(([seg, erp]) => [seg, BUDGET_SEGMENTS[erp[0]]?.[1] ?? 230]))

/** Yönetim P&L'inde bir masanın bir ayı. `kind`: realized | budget */
export function segmentMonth(seg, weight, key, kind) {
  const r = rng(seedOf(`${seg}|${key}|${kind}`))
  const hq = weight === 0
  const qty = hq ? 0 : Math.round(weight * 9000 * (0.7 + 0.6 * r()))
  const price = PRICE[seg] * (0.94 + 0.12 * r())
  const revenue = hq ? 0 : round(qty * price)
  const pl = hq ? 0 : round(revenue * (0.042 + 0.028 * r()) * (kind === "budget" ? 1.08 : 1))
  const fix = -round((hq ? 98000 : 25000 * weight + 8000) * (0.85 + 0.3 * r()))
  const ebitda = round(pl + fix + (hq ? 0 : 10000 * r()))
  const net = round(ebitda - round(revenue * 0.004))
  return { qty, revenue, pl, fix, ebitda, net }
}

const months = new Map()

/**
 * Ayın bütçesi ERP segmentlerine bölünmüş hâliyle: satış, alış, ticari gider, sabit gider, finansman.
 * Satırlar kendi oranlarında kurulur, sonra hepsi birlikte ayın bütçesine ölçeklenir.
 */
export function hqBudget(key) {
  if (!months.has(key)) months.set(key, splitMonth(key))
  return months.get(key)
}

function splitMonth(key) {
  const target = PNL_SEGMENTS.reduce((a, [seg, , weight]) => a + segmentMonth(seg, weight, key, "budget").net, 0)
  const r = rng(seedOf(`hq|${key}`))
  const span = (a, b) => a + (b - a) * r()
  const parts = Object.entries(BUDGET_SEGMENTS).map(([segment, [qty, price]]) => {
    const tons = qty * (0.75 + 0.5 * Math.abs(Math.sin((Number(key.slice(5)) + segment.length) * 0.9)))
    const sales = tons * price
    const purchase = sales * span(0.905, 0.93)
    const trade = sales * span(0.02, 0.035)
    const fixed = sales * span(0.006, 0.014)
    const finance = sales * 0.006
    return { segment, tons, sales, purchase, trade, fixed, finance, net: sales - purchase - trade - fixed - finance }
  })
  const k = target / parts.reduce((a, x) => a + x.net, 0)
  return parts.map((x) => {
    const [sales, purchase, trade, fixed, finance] = [x.sales, x.purchase, x.trade, x.fixed, x.finance].map((v) => round(v * k))
    return { segment: x.segment, tons: Math.round(x.tons * k), sales, purchase, trade, fixed, finance, net: round(sales - purchase - trade - fixed - finance) }
  })
}
