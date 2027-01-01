/**
 * DEMO: kurgusal finans verisi — sabit giderler (gerçekleşen, planlanan, bütçe), yönetim P&L'i
 * (aylık özet + tablo satırları) ve Power BI kaynaklı "gerçekleşen" özetin sahte karşılıkları.
 */
import { buildTrade, dayMs, isoAt, tradeWorld } from "./demoTrade"
import { hqBudget, rng, seedOf, segmentMonth } from "./emBudget"
import {
  ACCOUNTS, BUDGET_SEGMENTS, COMPANY_NAMES, ENERGY_AREA, ENERGY_CENTERS, FX_DIRECT, GROUP_CHILDREN, GROUP_SEGMENT, MAIN_AREA,
  PNL_SEGMENTS, SUBSIDIARY_CENTERS, TRADE_CENTERS, recordNo, subsidiaryAccount,
} from "./world"

const DAY = 86400000
const R = rng(77031)
const between = (a, b) => a + (b - a) * R()
const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d
const pad = (n, w) => String(n).padStart(w, "0")
const TODAY = dayMs(0)
const NOW = new Date(TODAY)

// Mali yıl Temmuz'da başlar
const FY_START = NOW.getUTCMonth() >= 6 ? NOW.getUTCFullYear() : NOW.getUTCFullYear() - 1
const fyLabel = (y) => `${String(y).slice(2)}-${String(y + 1).slice(2)}`
const monthKey = (y, m) => `${y}-${pad(m, 2)}`
function fyMonths(fy) {
  return Array.from({ length: 12 }, (_, k) => {
    const y = fy + (k >= 6 ? 1 : 0)
    const m = ((6 + k) % 12) + 1
    return { y, m, key: monthKey(y, m) }
  })
}
const CURRENT_KEY = monthKey(NOW.getUTCFullYear(), NOW.getUTCMonth() + 1)
const isClosedMonth = (key) => key < CURRENT_KEY

/* ── Sabit gider merkezleri ve kalemleri ── */
/** Fişi yazan şirket, merkez, ağırlık, hesap planı bağlı şirketin mi */
const LEDGERS = [
  ...TRADE_CENTERS.map(([center, , w]) => [MAIN_AREA, center, w, false]),
  ...SUBSIDIARY_CENTERS.map(([area, center, , w]) => [area, center, w, true]),
  ...ENERGY_CENTERS.map(([center, , w]) => [ENERGY_AREA, center, w, false]),
]

// Kategori → aylık taban, metin, karşı taraflar
const CAT_ITEMS = {
  "Business trips": {
    base: 5200,
    texts: ["Flight tickets", "Accommodation", "Per diem", "Airport transfer", "Visa fees"],
    parties: ["SKYLINE TRAVEL AGENCY", "GRANDVIEW HOTELS LLC", "BLUE ROUTE TOURISM", "METRO TRANSFER SERVICES"],
  },
  "Guest relations": {
    base: 2600,
    texts: ["Client dinner", "Business lunch", "Corporate gifts", "Guest hosting"],
    parties: ["BOSPHORUS DINING CO.", "OLIVE & SALT RESTAURANT", "ARTISAN GIFT HOUSE", "HARBOR LOUNGE"],
  },
  "Advisory fees": {
    base: 7400,
    texts: ["Legal advisory", "Audit fees", "Tax consultancy", "Inspection & analysis", "Management consulting"],
    parties: ["LEXGATE LAW PARTNERS", "NUMERA AUDIT & TAX", "CLEARPOINT ADVISORY", "PLUMBLINE SURVEYORS LTD"],
  },
  "Events & promotion": {
    base: 3100,
    texts: ["Trade fair stand", "Sample shipment", "Market research", "Social media campaign", "Brochure design"],
    parties: ["ATLAS FAIRS LTD", "BRIGHTPATH EVENTS", "FIELDNOTE RESEARCH", "PIXELCRAFT STUDIO"],
  },
}
/* "Hepsini göster" açılınca görünen kategoriler. Kendi rastgele dizisinden üretilir: varsayılan dört
   kategorinin rakamları bunlardan etkilenmez. `hq`: yalnız merkez ofislerde oluşan kalemler. */
const MORE_ITEMS = {
  "Payroll": { base: 21500, count: 1, texts: ["Payroll", "Overtime", "Quarterly bonus accrual"], parties: ["PAYROLL"] },
  "Staff benefits": { base: 2900, count: 1, texts: ["Meal cards", "Health insurance", "Staff shuttle"], parties: ["MEALPOINT CARD SERVICES", "CAREWELL INSURANCE"] },
  "Office leases": { base: 6400, count: 1, texts: ["Office rent", "Building service charge"], parties: ["MAPLE COURT REAL ESTATE", "HARBORVIEW PROPERTIES"] },
  "Fuel & tolls": { base: 900, count: 2, texts: ["Fuel", "Highway tolls", "Vehicle service"], parties: ["PETROLINE FUEL CARDS", "CITY AUTO SERVICE"] },
  "Fleet leases": { base: 1700, count: 1, texts: ["Fleet lease"], parties: ["NORTHWAY FLEET LEASING"] },
  "Asset depreciation": { base: 1300, count: 1, texts: ["Depreciation · office equipment", "Depreciation · leasehold improvements"], parties: [""] },
  "Stationery & supplies": { base: 420, count: 1, texts: ["Stationery", "Printer supplies"], parties: ["PAPERLINE OFFICE SUPPLY"] },
  "Phone & data lines": { base: 680, count: 1, texts: ["Mobile lines", "Internet & data line"], parties: ["TELNOVA COMMUNICATIONS"] },
  "Repairs & upkeep": { base: 540, count: 1, texts: ["Air conditioning maintenance", "Office repairs"], parties: ["FIXWELL FACILITY SERVICES"] },
  "Duties & registry": { base: 610, count: 1, texts: ["Notary & registration fees", "Stamp duty"], parties: ["CITY TAX OFFICE"] },
  "Insurance policies": { base: 730, count: 1, texts: ["Office insurance", "Liability insurance"], parties: ["SAFEHAVEN INSURANCE"] },
  "Contracted services": { base: 2300, count: 1, texts: ["Software subscriptions", "Security services", "Cleaning services"], parties: ["CLOUDPEAK SOFTWARE", "GUARDLINE SECURITY"] },
  "Power & heating": { base: 560, count: 1, texts: ["Electricity", "Heating"], parties: ["METRO ENERGY SUPPLY"] },
}
const CREATORS = ["pelin.kocabas", "can.yildiz", "baris.taskin", "seda.onal", "derya.celik", "mert.aksoy"]

const accountsFor = (category, subsidiary) =>
  ACCOUNTS.flatMap(([acc, , cat], i) => (cat === category ? [subsidiary ? subsidiaryAccount(i) : acc] : []))

// Ad bir kez yazılır: binlerce fiş satırında tek tek biçimlemek açılışta ekranı kilitliyordu.
const MONTH_NAMES = Array.from({ length: 12 }, (_, k) => new Date(Date.UTC(2026, k, 1)).toLocaleString("en-US", { month: "long", timeZone: "UTC" }))
const monthName = (_, m) => MONTH_NAMES[m - 1]

/* ── Gerçekleşen sabit gider fiş satırları ── */
function fixedCostLines(budget) {
  const out = []
  let n = 0
  let journal = 410000
  const months = [...fyMonths(FY_START - 1), ...fyMonths(FY_START)].filter((x) => x.key <= CURRENT_KEY)
  const emit = (company, center, weight, subsidiary) => {
    for (const { y, m } of months) {
      for (const [cat, info] of Object.entries(CAT_ITEMS)) {
        const count = 1 + Math.floor(R() * 3)
        const accs = accountsFor(cat, subsidiary)
        for (let k = 0; k < count; k++) {
          // Fiş ayın kendi gününde görünür: içinde bulunulan ayda henüz gelmemiş günler atlanır.
          const doc = Date.UTC(y, m - 1, 1 + Math.floor(R() * new Date(Date.UTC(y, m, 0)).getUTCDate()))
          const created = Math.min(TODAY, doc + Math.floor(between(0, 9)) * DAY + 9 * 3600000 + Math.floor(R() * 8) * 3600000)
          const amount = round((info.base * weight * between(0.22, 0.62)) / count)
          n++
          journal += 3
          const line = {
            mserp_tryaifixedcostlineentityid: `00012bec-0000-4000-8000-${pad(n, 12)}`,
            mserp_company: company,
            mserp_companyname: COMPANY_NAMES[company.toUpperCase()] ?? company.toUpperCase(),
            mserp_mainaccountid: accs[Math.floor(R() * accs.length)],
            mserp_voucher: recordNo.voucher(110000 + n),
            mserp_transactiontext: `${info.texts[Math.floor(R() * info.texts.length)]} · ${monthName(y, m)}`,
            mserp_documentdate: isoAt(doc),
            mserp_accountingdate: isoAt(doc),
            mserp_vouchercreateddatetime: isoAt(created),
            mserp_vouchercreatedby: CREATORS[Math.floor(R() * CREATORS.length)],
            mserp_costcenter: center,
            mserp_partyname: info.parties[Math.floor(R() * info.parties.length)],
            mserp_partycode: recordNo.supplier(200 + Math.floor(R() * 80)),
            mserp_reportingcurrencyamount: amount,
            mserp_generaljournalentry_bigint: journal,
          }
          if (doc <= TODAY) out.push(line)
        }
      }
    }
  }
  for (const ledger of LEDGERS) emit(...ledger)
  // Bu ay bütçesini aşan üç merkez (Notifications ve sohbet): tek kalemde, ayın bütçesinin biraz üstünde
  const overBudget = (center, times) => {
    const month = budget.filter((b) => b.mserp_costcenter === center && b.mserp_fiscalperioddate.startsWith(CURRENT_KEY))
    return Math.round((month.reduce((sum, b) => sum + b.mserp_annualbudgetamount, 0) * times) / 100) * 100
  }
  const [manilaArea, manila] = SUBSIDIARY_CENTERS[0]
  const spikes = [
    [MAIN_AREA, "Gdańsk Office", "Advisory fees", overBudget("Gdańsk Office", 1.24), "Port survey & legal advice · Gdańsk", "PLUMBLINE SURVEYORS LTD", false],
    [MAIN_AREA, "Management", "Business trips", overBudget("Management", 1.08), "Board visit · Manila & Bangkok", "SKYLINE TRAVEL AGENCY", false],
    [manilaArea, manila, "Guest relations", overBudget(manila, 1.31), "Customer reception · Manila", "HARBOR LOUNGE", true],
  ]
  for (const [company, center, cat, amount, text, party, sub] of spikes) {
    const accs = accountsFor(cat, sub)
    n++
    journal += 3
    const doc = Math.max(TODAY - 6 * DAY, Date.UTC(NOW.getUTCFullYear(), NOW.getUTCMonth(), 1))
    out.push({
      mserp_tryaifixedcostlineentityid: `00012bec-0000-4000-8000-${pad(n, 12)}`,
      mserp_company: company,
      mserp_companyname: COMPANY_NAMES[company.toUpperCase()] ?? company.toUpperCase(),
      mserp_mainaccountid: accs[0],
      mserp_voucher: recordNo.voucher(110000 + n),
      mserp_transactiontext: text,
      mserp_documentdate: isoAt(doc),
      mserp_accountingdate: isoAt(doc),
      mserp_vouchercreateddatetime: isoAt(Math.min(TODAY, doc + DAY) + 10 * 3600000),
      mserp_vouchercreatedby: "pelin.kocabas",
      mserp_costcenter: center,
      mserp_partyname: party,
      mserp_partycode: recordNo.supplier(300 + (n % 50)),
      mserp_reportingcurrencyamount: amount,
      mserp_generaljournalentry_bigint: journal,
    })
  }
  return out
}

/** Varsayılan dört kategorinin dışındaki fişler (yalnız "Hepsini göster" ile görünür). */
function moreFixedCostLines(startAt) {
  const r = rng(40417)
  const span = (a, b) => a + (b - a) * r()
  const out = []
  let n = startAt
  const months = [...fyMonths(FY_START - 1), ...fyMonths(FY_START)].filter((x) => x.key <= CURRENT_KEY)
  const emit = (company, center, weight, subsidiary) => {
    for (const { y, m } of months) {
      for (const [cat, info] of Object.entries(MORE_ITEMS)) {
        const accs = accountsFor(cat, subsidiary)
        for (let k = 0; k < info.count; k++) {
          // Bu giderler ayın son günlerinde kaydedilir; içinde bulunulan ayda yalnız ilk günlerdekiler var.
          const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
          const day = Math.floor(span(1, last + 1))
          const doc = Date.UTC(y, m - 1, day)
          if (doc > TODAY) continue
          n++
          out.push({
            mserp_tryaifixedcostlineentityid: `00012bec-0000-4000-8000-${pad(n, 12)}`,
            mserp_company: company,
            mserp_companyname: COMPANY_NAMES[company.toUpperCase()] ?? company.toUpperCase(),
            mserp_mainaccountid: accs[Math.floor(r() * accs.length)],
            mserp_voucher: recordNo.voucher(110000 + n),
            mserp_transactiontext: `${info.texts[Math.floor(r() * info.texts.length)]} · ${monthName(y, m)}`,
            mserp_documentdate: isoAt(doc),
            mserp_accountingdate: isoAt(doc),
            mserp_vouchercreateddatetime: isoAt(Math.min(TODAY, doc + DAY) + 10 * 3600000),
            mserp_vouchercreatedby: CREATORS[Math.floor(r() * CREATORS.length)],
            mserp_costcenter: center,
            mserp_partyname: info.parties[Math.floor(r() * info.parties.length)],
            mserp_partycode: recordNo.supplier(300 + Math.floor(r() * 80)),
            mserp_reportingcurrencyamount: round((info.base * weight * span(0.88, 1.12)) / info.count),
            mserp_generaljournalentry_bigint: 510000 + n * 3,
          })
        }
      }
    }
  }
  for (const ledger of LEDGERS) emit(...ledger)
  return out
}

/** O kategorilerin aylık bütçesi (planı yok). */
function moreBudgets(startAt) {
  const r = rng(40418)
  const out = []
  let b = startAt
  const centers = LEDGERS.map(([, center, w]) => [center, w])
  for (const fy of [FY_START - 1, FY_START]) {
    for (const [center, w] of centers) {
      for (const [cat, info] of Object.entries(MORE_ITEMS)) {
        const monthly = round(info.base * w * (0.96 + 0.12 * r()))
        for (const { y, m } of fyMonths(fy)) {
          b++
          out.push({
            mserp_tryaimonthlybudgetplanningtableentityid: `00012b4a-0000-4000-8000-${pad(b, 12)}`,
            mserp_trydataareaid: MAIN_AREA,
            mserp_costcenter: center,
            mserp_ledgercategory: cat,
            mserp_fiscalperioddate: isoAt(Date.UTC(y, m - 1, 1)),
            mserp_annualbudgetamount: monthly,
            mserp_tryannualbudgetplanning_annualbudgetamount: round(monthly * 12),
            mserp_tryannualbudgetplanning_fiscalperiod: `${fy}-${fy + 1}`,
          })
        }
      }
    }
  }
  return out
}

/* ── Planlanan (forecast) ve bütçe ── */
function plansAndBudgets() {
  const planned = []
  const budget = []
  let n = 0
  let b = 0
  const centers = LEDGERS.map(([, center, w]) => [center, w])
  for (const fy of [FY_START - 1, FY_START]) {
    const months = fyMonths(fy)
    for (const [center, w] of centers) {
      for (const [cat, info] of Object.entries(CAT_ITEMS)) {
        const monthly = months.map(() => round(info.base * w * between(0.45, 0.75)))
        const annual = round(monthly.reduce((s, v) => s + v, 0))
        months.forEach(({ y, m }, k) => {
          b++
          budget.push({
            mserp_tryaimonthlybudgetplanningtableentityid: `00012b4a-0000-4000-8000-${pad(b, 12)}`,
            mserp_trydataareaid: MAIN_AREA,
            mserp_costcenter: center,
            mserp_ledgercategory: cat,
            mserp_fiscalperioddate: isoAt(Date.UTC(y, m - 1, 1)),
            mserp_annualbudgetamount: monthly[k],
            mserp_tryannualbudgetplanning_annualbudgetamount: annual,
            mserp_tryannualbudgetplanning_fiscalperiod: `${fy}-${fy + 1}`,
          })
          // Plan: geçmiş aylarda yok (gerçekleşen var), bu ay küçük bir kalan, sonraki aylar bütçeye yakın
          const key = monthKey(y, m)
          const share = key < CURRENT_KEY ? 0 : key === CURRENT_KEY ? between(0.05, 0.2) : between(0.8, 1.1)
          if (share > 0 && R() < 0.75) {
            n++
            const day = key === CURRENT_KEY ? Math.min(28, NOW.getUTCDate() + 1) : 5 + Math.floor(R() * 20)
            planned.push({
              mserp_tryaifixedcostprojectentityid: `00012b4c-0000-4000-8000-${pad(n, 12)}`,
              mserp_trydataareaid: MAIN_AREA,
              mserp_costcenter: center,
              mserp_ledgercategory: cat,
              mserp_fiscalperioddate: isoAt(Date.UTC(y, m - 1, day)),
              mserp_annualbudgetamount: round(monthly[k] * share),
              mserp_description: `${info.texts[Math.floor(R() * info.texts.length)]} · ${monthName(y, m)} ${y}`,
            })
          }
        })
      }
    }
  }
  return { planned, budget }
}

/* ── Yönetim P&L'i ── */
/**
 * Gerçekleşen ay: masaların kendi sonucu. Yılın toplamı, içindeki HQ seferlerinin kârından küçük çıkamaz:
 * küçük kalırsa fark ticaret kârına, masaların payı oranında eklenir.
 */
function realizedMonth(key, lift) {
  const segs = PNL_SEGMENTS.map(([s, , w]) => ({ s, ...segmentMonth(s, w, key, "realized") }))
  const sum = (f) => segs.reduce((a, x) => a + x[f], 0)
  const more = ((lift - 1) * sum("net")) / sum("pl")
  return segs.map((x) => {
    const up = round(x.pl * more)
    return { ...x, pl: round(x.pl + up), ebitda: round(x.ebitda + up), net: round(x.net + up) }
  })
}

/** Yılın kapanan aylarında birleşik sonucun HQ'nun üstünde kalması için gereken kat (çoğu gün 1). */
function consolidatedLift(fy) {
  const keys = fyMonths(fy).map((x) => x.key)
  const hq = voyageEconomics().reduce((a, e) => a + (e.realized && keys.includes(e.key) ? e.realPL : 0), 0)
  const own = keys.filter(isClosedMonth).reduce((a, key) => a + realizedMonth(key, 1).reduce((t, x) => t + x.net, 0), 0)
  return own > 0 ? Math.max(1, (hq * 1.03) / own) : 1
}

function pnlMonths() {
  const out = []
  let n = 0
  const id = () => `7a000000-0000-4000-8000-${pad(++n, 12)}`
  for (const fy of [FY_START - 1, FY_START]) {
    const label = fyLabel(fy)
    out.push({
      tyro_tradepnlmonthid: id(),
      tyro_name: `year|${label}`,
      tyro_kind: "year",
      tyro_fiscalyear: label,
      tyro_month: null,
      tyro_segment: null,
      tyro_sortorder: 0,
      tyro_hassegments: false,
      tyro_hasbudget: true,
      tyro_segmentgroups: JSON.stringify([{ parent: GROUP_SEGMENT, children: GROUP_CHILDREN }]),
      tyro_volumeton: null,
      tyro_revenueusd: null,
      tyro_plusd: null,
      tyro_fixcostusd: null,
      tyro_ebitdausd: null,
      tyro_tradebudgetusd: null,
      tyro_netplusd: null,
    })
    const lift = consolidatedLift(fy)
    for (const kind of ["realized", "budget"]) {
      for (const { key } of fyMonths(fy)) {
        if (kind === "realized" && !isClosedMonth(key)) continue
        const segs = kind === "realized" ? realizedMonth(key, lift) : PNL_SEGMENTS.map(([s, , w]) => ({ s, ...segmentMonth(s, w, key, kind) }))
        const sum = (f) => round(segs.reduce((a, x) => a + x[f], 0))
        const row = (segment, sort, v, hasSeg) => ({
          tyro_tradepnlmonthid: id(),
          tyro_name: `${kind}|${label}|${key}|${segment ?? "*"}`,
          tyro_kind: kind,
          tyro_fiscalyear: label,
          tyro_month: key,
          tyro_segment: segment,
          tyro_sortorder: sort,
          tyro_hassegments: hasSeg,
          tyro_hasbudget: false,
          tyro_segmentgroups: null,
          tyro_volumeton: v.qty,
          tyro_revenueusd: v.revenue,
          tyro_plusd: kind === "realized" ? v.pl : null,
          tyro_fixcostusd: kind === "realized" ? v.fix : null,
          tyro_ebitdausd: kind === "realized" ? v.ebitda : null,
          tyro_tradebudgetusd: kind === "realized" ? 0 : null,
          tyro_netplusd: v.net,
        })
        out.push(row(null, 0, { qty: sum("qty"), revenue: sum("revenue"), pl: sum("pl"), fix: sum("fix"), ebitda: sum("ebitda"), net: sum("net") }, true))
        segs.forEach((x, i) => out.push(row(x.s, i + 1, x, false)))
      }
    }
  }
  return out
}

const GROUP_NODE = `${GROUP_SEGMENT}#group`
const LINES = [
  "volume", "netRevenue", "cogs", "grossProfit", "variableCosts", "contributionMargin", "totalFixed",
  "fixedExpenses", "emReflections", "holdingReflections", "depr", "ebit", "depreciationPlus", "ebitda",
  "financeIncome", "fxGain", "otherIncome", "ebt",
]

function statementValues(seg, w, key, budget) {
  const v = segmentMonth(seg, w, key, budget ? "budget" : "realized")
  const r = rng(seedOf(`${seg}|${key}|${budget ? "budget" : "realized"}|lines`))
  const volume = v.qty
  const netRevenue = v.revenue
  const grossProfit = round(netRevenue * (0.06 + 0.04 * r()))
  const cogs = round(grossProfit - netRevenue)
  const variableCosts = -round(netRevenue * (0.008 + 0.01 * r()))
  const contributionMargin = round(grossProfit + variableCosts)
  const fixedExpenses = v.fix
  const emReflections = 0
  const holdingReflections = -round(Math.abs(v.fix) * 0.25)
  const totalFixed = round(fixedExpenses + emReflections + holdingReflections)
  const depr = -round(Math.abs(v.fix) * 0.05)
  const ebit = round(contributionMargin + totalFixed + depr)
  const depreciationPlus = round(-depr * 6)
  const ebitda = round(ebit + depreciationPlus)
  const financeIncome = -round(netRevenue * 0.012)
  const fxGain = budget ? 0 : round((r() - 0.5) * 24000)
  const otherIncome = budget ? 0 : round(r() * 15000)
  const ebt = round(ebit + financeIncome + fxGain + otherIncome)
  return { volume, netRevenue, cogs, grossProfit, variableCosts, contributionMargin, totalFixed, fixedExpenses, emReflections, holdingReflections, depr, ebit, depreciationPlus, ebitda, financeIncome, fxGain, otherIncome, ebt }
}

function statementLines() {
  const out = []
  let n = 0
  // Son kapanan üç ay (cari mali yıl) + önceki yılın son ayı
  const closed = [...fyMonths(FY_START - 1), ...fyMonths(FY_START)].filter((x) => isClosedMonth(x.key))
  const reports = closed.slice(-3)
  if (!reports.some((x) => x.key === `${FY_START}-06`)) reports.unshift({ key: `${FY_START}-06`, y: FY_START, m: 6 })
  for (const rep of reports) {
    const fy = rep.m >= 7 ? rep.y : rep.y - 1
    const months = fyMonths(fy)
    const idx = months.findIndex((x) => x.key === rep.key)
    const ytd = months.slice(0, idx + 1)
    const next = months[idx + 1]?.key ?? null
    const seriesFor = (seg, w) => {
      const acc = (keys, budget) => {
        const t = Object.fromEntries(LINES.map((l) => [l, 0]))
        for (const k of keys) {
          const v = statementValues(seg, w, k, budget)
          for (const l of LINES) t[l] += v[l]
        }
        return t
      }
      return {
        actualmonth: acc([rep.key], false),
        budgetmonth: acc([rep.key], true),
        actualytd: acc(ytd.map((x) => x.key), false),
        budgetytd: acc(ytd.map((x) => x.key), true),
        budgetnext: next ? acc([next], true) : null,
        budgetfy: acc(months.map((x) => x.key), true),
      }
    }
    const segs = [["EM Total", null, false, null], ...PNL_SEGMENTS.map(([s, , w]) => [s, w, false, GROUP_CHILDREN.includes(s) ? GROUP_NODE : null]), [GROUP_NODE, null, true, null]]
    const totals = {}
    PNL_SEGMENTS.forEach(([s, , w]) => (totals[s] = seriesFor(s, w)))
    const sumOf = (names) => {
      const keys = ["actualmonth", "budgetmonth", "actualytd", "budgetytd", "budgetnext", "budgetfy"]
      return Object.fromEntries(keys.map((k) => [k, Object.fromEntries(LINES.map((l) => [l, names.reduce((a, s) => a + (totals[s][k]?.[l] ?? 0), 0)]))]))
    }
    segs.forEach(([segId, , isGroup, parent], si) => {
      const vals = segId === "EM Total" ? sumOf(PNL_SEGMENTS.map((x) => x[0])) : isGroup ? sumOf(GROUP_CHILDREN) : totals[segId]
      const name = isGroup ? GROUP_SEGMENT : segId
      LINES.forEach((line, li) => {
        n++
        out.push({
          tyro_tradepnlstatementlineid: `7b000000-0000-4000-8000-${pad(n, 12)}`,
          tyro_name: `${rep.key}|${segId}|${line}`,
          tyro_reportmonth: rep.key,
          tyro_fiscalyear: fyLabel(fy),
          tyro_nextmonth: next,
          tyro_source: `TYRO EM Management Pack ${rep.key}.xlsx`,
          tyro_segmentid: segId,
          tyro_segmentname: name,
          tyro_parentid: parent,
          tyro_isgroup: isGroup,
          tyro_sortorder: round(si + li * 0.01, 2),
          tyro_line: line,
          tyro_actualmonth: round(vals.actualmonth[line]),
          tyro_budgetmonth: round(vals.budgetmonth[line]),
          tyro_actualytd: round(vals.actualytd[line]),
          tyro_budgetytd: round(vals.budgetytd[line]),
          tyro_budgetnext: vals.budgetnext ? round(vals.budgetnext[line]) : null,
          tyro_budgetfy: round(vals.budgetfy[line]),
        })
      })
    })
  }
  return out
}

export const FINANCE_TABLES = [
  "mserp_tryaifixedcostlineentities", "mserp_tryaifixedcostprojectentities", "mserp_tryaimonthlybudgetplanningtableentities",
  "mserp_generaljournalaccountentrybientities", "mserp_generaljournalentrybientities", "tyro_tradepnlmonths", "tyro_tradepnlstatementlines",
]

let world = null
export function buildFinance() {
  world ??= (() => {
    const { planned, budget } = plansAndBudgets()
    const lines = fixedCostLines(budget)
    return {
      mserp_tryaifixedcostlineentities: [...lines, ...moreFixedCostLines(20000)],
      mserp_tryaifixedcostprojectentities: planned,
      mserp_tryaimonthlybudgetplanningtableentities: [...budget, ...moreBudgets(budget.length)],
      mserp_generaljournalaccountentrybientities: [],
      // Fiş başlıkları yalnız ikinci defter katmanı sorulurken okunur; demoda bütün fişler ana defterde.
      mserp_generaljournalentrybientities: [],
      tyro_tradepnlmonths: pnlMonths(),
      tyro_tradepnlstatementlines: statementLines(),
    }
  })()
  return world
}

/* ── Power BI özetlerinin sahte karşılıkları (/api/trade/emBi*) ── */
let economics = null
/**
 * Sefer başına beklenen ve gerçekleşen kâr. Faturaya göre tablo uygulamada aynı fiş satırlarından toplanır;
 * burada da onlardan: iki tablo aynı seferleri başka aylara yazar (fatura ayı, teslim ayı), toplamları aynıdır.
 */
function voyageEconomics() {
  economics ??= (() => {
    const { leaves, invoices, realized, estimated } = tradeWorld()
    const by = new Map(leaves.map(({ row, meta: m }) => [m.projid, { m, loaded: row.mserp_cargoquantity, sales: 0, purchase: 0, spent: 0, tons: 0, unit: 0 }]))
    for (const r of invoices) {
      const e = by.get(r.mserp_projid)
      if (r.mserp_side === 1) {
        e.sales += r.mserp_lineamount
        e.tons += r.mserp_qty / 1000
      } else e.purchase += r.mserp_lineamount
    }
    for (const r of realized) by.get(r.mserp_projid).spent += r.mserp_projamountcur
    for (const r of estimated) by.get(r.mserp_projid).unit += r.mserp_expamountusdd
    return [...by.values()].map(({ m, loaded, sales, purchase, spent, tons, unit }) => ({
      m,
      key: new Date(m.exec).toISOString().slice(0, 7),
      revenue: m.qtyT * m.cfr,
      expected: m.qtyT * (m.cfr - m.fob) - loaded * unit,
      realized: m.dischEnd < TODAY,
      realTons: tons,
      realRevenue: sales,
      realPL: sales - purchase - spent,
    }))
  })()
  return economics
}

export function emBiRealized(fyRaw) {
  const fy = Number(fyRaw) || FY_START
  const econ = voyageEconomics()
  const segmentNames = [...new Set([...econ.map((e) => e.m.segment), ...Object.keys(BUDGET_SEGMENTS)])].sort()
  const months = []
  const segments = []
  for (const { key } of fyMonths(fy)) {
    const all = econ.filter((e) => e.key === key)
    const budget = hqBudget(key)
    const figures = (here, budgets) => {
      const sum = (f) => round(here.reduce((a, e) => a + f(e), 0))
      return {
        monthKey: key,
        projQtyTons: sum((e) => e.m.qtyT),
        projRevenueUsd: sum((e) => e.revenue),
        projPLUsd: sum((e) => e.expected),
        realQtyTons: sum((e) => (e.realized ? e.realTons : 0)),
        realRevenueUsd: sum((e) => (e.realized ? e.realRevenue : 0)),
        realPLUsd: sum((e) => (e.realized ? e.realPL : 0)),
        budgetUsd: round(budgets.reduce((a, b) => a + b.net, 0)),
      }
    }
    months.push(figures(all, budget))
    for (const segment of segmentNames) {
      segments.push({ segment, ...figures(all.filter((e) => e.m.segment === segment), budget.filter((b) => b.segment === segment)) })
    }
  }
  return { fy, months, segments, etlDate: new Date(TODAY - 6 * 3600000).toISOString(), fetchedAt: new Date().toISOString() }
}

export function emBiMonthDetail(month) {
  const econ = voyageEconomics().filter((e) => e.key === month)
  return {
    monthKey: month,
    projects: econ
      .map((e) => ({
        projectNo: e.m.projid,
        projectName: e.m.projname,
        segment: e.m.segment,
        vesselName: e.m.vessel,
        projQtyTons: e.m.qtyT,
        projRevenueUsd: round(e.revenue),
        projPLUsd: round(e.expected),
        realQtyTons: e.realized ? e.realTons : 0,
        realRevenueUsd: e.realized ? round(e.realRevenue) : 0,
        realPLUsd: e.realized ? round(e.realPL) : 0,
      }))
      .sort((a, b) => b.realPLUsd - a.realPLUsd),
    fetchedAt: new Date().toISOString(),
  }
}

export function fabricShipPlan() {
  const { leaves } = tradeWorld()
  return {
    // Durum etiketleri de gider: onlarsız her sefer "To be nominated" görünür.
    rows: leaves.map(({ row }) => ({ ...row })),
    etlDate: new Date(TODAY - 4 * 3600000).toISOString(),
    fetchedAt: new Date().toISOString(),
  }
}

/** Demuraj ve detention faturaları (Power BI kaynağı): gerçekleşen giderlerden, fiş × proje. */
export function fabricExposure() {
  const { leaves, realized } = tradeWorld()
  const line = (r) => ({
    projectNo: r.mserp_projid,
    expenseNum: r.mserp_expensenum,
    documentNum: r.mserp_documentnum,
    usd: r.mserp_projamountcur,
    lines: 1,
    date: r.mserp_transdate,
  })
  const demurrage = realized.filter((r) => /demur/i.test(r.mserp_description)).map(line)
  const detention = leaves.flatMap(({ row, meta: m }, i) => {
    const usd = Number(/Detention (\d+) USD/.exec(row.mserp_trydischargedemurragedesc ?? "")?.[1])
    if (!usd) return []
    return [{
      projectNo: m.projid,
      expenseNum: recordNo.expense(13000 + i),
      documentNum: recordNo.document(860000 + i * 3),
      usd,
      lines: 1,
      date: isoAt(Math.min(TODAY, m.dischEnd + 12 * DAY)),
    }]
  })
  return { demurrage, detention, etlDate: new Date(TODAY - 4 * 3600000).toISOString(), fetchedAt: new Date().toISOString() }
}

/** Günlük kurlar (para birimi → tarih → USD çarpanı): kur tablosunun sunucudan okunan hâli. */
export function liveFxRates() {
  const direct = Object.fromEntries(Object.entries(FX_DIRECT).map(([code, id]) => [id, code]))
  const rates = {}
  for (const r of buildTrade().mserp_exchangeratebientities) {
    const pair = r.mserp_exchangeratecurrencypair
    const raw = r.mserp_exchangerate
    ;(rates[direct[pair] ?? "TRY"] ??= {})[r.mserp_validfrom.slice(0, 10)] = direct[pair] ? raw / 100 : 100 / raw
  }
  return { rates }
}
