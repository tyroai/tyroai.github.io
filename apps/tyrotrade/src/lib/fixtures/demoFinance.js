/**
 * DEMO: kurgusal finans verisi — sabit giderler (gerçekleşen, planlanan, bütçe), yönetim P&L'i
 * (aylık özet + tablo satırları) ve Power BI kaynaklı "gerçekleşen" özetin sahte karşılıkları.
 */
import { COMPANY_NAMES, dayMs, isoAt, rng, tradeWorld } from "./demoTrade"
import { ACCOUNTS, ACCOUNT_CATEGORIES } from "./demoData"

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
const TRADE_CENTERS = [
  ["HQ - EXECUTIVE MANAGEMENT", 1.6],
  ["HQ - FINANCE", 1.1],
  ["HQ - EXECUTION / OPERATION", 1.3],
  ["HQ - SHARED COSTS", 0.9],
  ["BUSINESS DEVELOPMENT", 1.0],
  ["CBOT/HEDGE", 0.5],
  ["BRAZIL - PAPER TRADING", 0.4],
  ["DJIBOUTI - OPERATIONS", 0.8],
  ["ERITREA - OPERATIONS", 0.5],
  ["IRAN - OPERATIONS", 0.7],
  ["IRAQ - OPERATIONS", 1.2],
  ["VENEZ - TRADING", 0.6],
]
const SUB_COMPANIES = [
  ["gana", "GHANA - OPERATIONS", 0.6],
  ["tnga", "NIGERIA - OPERATIONS", 0.7],
]
const ENERGY_CENTERS = [
  ["CORPORATE", 1.2],
  ["POWER", 0.9],
  ["OILANDGAS", 0.8],
  ["VENEZ - INDUSTRIAL TRADING", 0.6],
  ["VENEZ - NON-AGRO BUSINESS", 0.5],
  ["NEWBUSINESS", 0.4],
]

// Kategori → hesap kalemleri (ACCOUNTS dizinleri), metin, karşı taraflar
const CAT_ITEMS = {
  "SEYEHAT GİDERİ": {
    base: 5200,
    texts: ["Flight tickets", "Accommodation", "Per diem", "Airport transfer", "Visa fees"],
    parties: ["SKYLINE TRAVEL AGENCY", "GRANDVIEW HOTELS LLC", "BLUE ROUTE TOURISM", "METRO TRANSFER SERVICES"],
  },
  "TEMSİL VE AĞIRLAMA G": {
    base: 2600,
    texts: ["Client dinner", "Business lunch", "Corporate gifts", "Guest hosting"],
    parties: ["BOSPHORUS DINING CO.", "OLIVE & SALT RESTAURANT", "ARTISAN GIFT HOUSE", "HARBOR LOUNGE"],
  },
  "DANISMANLIK/MÜŞAVİR": {
    base: 7400,
    texts: ["Legal advisory", "Audit fees", "Tax consultancy", "Inspection & analysis", "Management consulting"],
    parties: ["LEXGATE LAW PARTNERS", "NUMERA AUDIT & TAX", "CLEARPOINT ADVISORY", "SURVEYTECH INSPECTION LTD"],
  },
  "TANITIM VE PAZARLAMA": {
    base: 3100,
    texts: ["Trade fair stand", "Sample shipment", "Market research", "Social media campaign", "Brochure design"],
    parties: ["ATLAS FAIRS LTD", "BRIGHTPATH EVENTS", "INSIGHTLY RESEARCH", "PIXELCRAFT STUDIO"],
  },
}
const CREATORS = ["pelin.kocabas", "can.yildiz", "baris.taskin", "seda.onal", "derya.celik", "mert.aksoy"]

function accountsFor(category, subsidiary) {
  const idx = ACCOUNT_CATEGORIES.indexOf(category)
  const list = ACCOUNTS.map((a, i) => ({ a, i })).filter(({ a }) => a[2] === idx)
  return list.map(({ a, i }) => (subsidiary ? `41${pad(10200 + i, 5)}` : a[0]))
}

const monthName = (y, m) => new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-US", { month: "long", timeZone: "UTC" })

/* ── Gerçekleşen sabit gider fiş satırları ── */
function fixedCostLines() {
  const out = []
  let n = 0
  let journal = 5645500000
  const months = [...fyMonths(FY_START - 1), ...fyMonths(FY_START)].filter((x) => x.key <= CURRENT_KEY)
  const emit = (company, center, weight, subsidiary) => {
    for (const { y, m, key } of months) {
      for (const [cat, info] of Object.entries(CAT_ITEMS)) {
        const count = 1 + Math.floor(R() * 3)
        const accs = accountsFor(cat, subsidiary)
        for (let k = 0; k < count; k++) {
          const lastDay = key === CURRENT_KEY ? NOW.getUTCDate() : new Date(Date.UTC(y, m, 0)).getUTCDate()
          const day = 1 + Math.floor(R() * Math.max(1, lastDay - 1))
          const doc = Date.UTC(y, m - 1, day)
          const created = Math.min(TODAY, doc + Math.floor(between(0, 9)) * DAY + 9 * 3600000 + Math.floor(R() * 8) * 3600000)
          const amount = round((info.base * weight * between(0.22, 0.62)) / count)
          n++
          journal += 3
          out.push({
            mserp_tryaifixedcostlineentityid: `00012bec-0000-4000-8000-${pad(n, 12)}`,
            mserp_company: company,
            mserp_companyname: COMPANY_NAMES[company.toUpperCase()] ?? company.toUpperCase(),
            mserp_mainaccountid: accs[Math.floor(R() * accs.length)],
            mserp_voucher: `${company.toUpperCase()}-${pad(110000 + n, 6)}`,
            mserp_transactiontext: `${info.texts[Math.floor(R() * info.texts.length)]} · ${monthName(y, m)}`,
            mserp_documentdate: isoAt(doc),
            mserp_accountingdate: isoAt(doc),
            mserp_vouchercreateddatetime: isoAt(created),
            mserp_vouchercreatedby: CREATORS[Math.floor(R() * CREATORS.length)],
            mserp_costcenter: center,
            mserp_partyname: info.parties[Math.floor(R() * info.parties.length)],
            mserp_partycode: `SU${pad(200 + Math.floor(R() * 80), 4)}`,
            mserp_reportingcurrencyamount: amount,
            mserp_generaljournalentry_bigint: journal,
          })
        }
      }
    }
  }
  for (const [center, w] of TRADE_CENTERS) emit("dtrk", center, w, false)
  for (const [company, center, w] of SUB_COMPANIES) emit(company, center, w, true)
  for (const [center, w] of ENERGY_CENTERS) emit("tusa", center, w, false)
  // Bu ay bütçeyi aşan birkaç merkez (uyarılar ve "bütçe aşımı" kartı için)
  const spikes = [
    ["dtrk", "IRAQ - OPERATIONS", "DANISMANLIK/MÜŞAVİR", 9800, "Port survey & legal advisory · Umm Qasr", "SURVEYTECH INSPECTION LTD", false],
    ["dtrk", "HQ - EXECUTIVE MANAGEMENT", "SEYEHAT GİDERİ", 8400, "Board visit · Dubai & Muscat", "SKYLINE TRAVEL AGENCY", false],
    ["gana", "GHANA - OPERATIONS", "TEMSİL VE AĞIRLAMA G", 3900, "Customer reception · Accra", "HARBOR LOUNGE", true],
  ]
  for (const [company, center, cat, amount, text, party, sub] of spikes) {
    const accs = accountsFor(cat, sub)
    n++
    journal += 3
    const doc = TODAY - 6 * DAY
    out.push({
      mserp_tryaifixedcostlineentityid: `00012bec-0000-4000-8000-${pad(n, 12)}`,
      mserp_company: company,
      mserp_companyname: COMPANY_NAMES[company.toUpperCase()] ?? company.toUpperCase(),
      mserp_mainaccountid: accs[0],
      mserp_voucher: `${company.toUpperCase()}-${pad(110000 + n, 6)}`,
      mserp_transactiontext: text,
      mserp_documentdate: isoAt(doc),
      mserp_accountingdate: isoAt(doc),
      mserp_vouchercreateddatetime: isoAt(doc + DAY + 10 * 3600000),
      mserp_vouchercreatedby: "pelin.kocabas",
      mserp_costcenter: center,
      mserp_partyname: party,
      mserp_partycode: `SU${pad(300 + n % 50, 4)}`,
      mserp_reportingcurrencyamount: amount,
      mserp_generaljournalentry_bigint: journal,
    })
  }
  return out
}

/* ── Planlanan (forecast) ve bütçe ── */
function plansAndBudgets() {
  const planned = []
  const budget = []
  let n = 0
  let b = 0
  const centers = [...TRADE_CENTERS, ...ENERGY_CENTERS, ...SUB_COMPANIES.map(([, c, w]) => [c, w])]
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
            mserp_trydataareaid: "dtrk",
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
              mserp_trydataareaid: "dtrk",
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
const PNL_SEGMENTS = [
  ["Iraq Wheat", ["Iraq Wheat"], 1.0],
  ["Iraq (Excl. Wheat)", ["Iraq"], 0.9],
  ["Iran", ["Iran"], 1.0],
  ["Djibouti", ["Djibouti"], 0.45],
  ["Eritrea", ["Eritrea"], 0.35],
  ["Ghana", ["Ghana"], 0.4],
  ["Nigeria", ["Nigeria"], 0.55],
  ["Venezuela", ["Central America"], 0.5],
  ["Papertrade", [], 0.15],
  ["CBOT Hedge Desk", [], 0.12],
  ["Trading Co.", ["International", "Wheat", "East Africa"], 0.6],
  ["International HQ", [], 0],
  ["Emerging Markets HQ", [], 0],
]
const GROUP_CHILDREN = ["Ghana", "Eritrea", "Djibouti", "CBOT Hedge Desk", "Papertrade", "Trading Co."]

function segmentMonth(seg, weight, key, kind) {
  const r = rng(`${seg}|${key}|${kind}`.split("").reduce((s, c) => s * 31 + c.charCodeAt(0), 7) >>> 0)
  const hq = weight === 0
  const qty = hq ? 0 : Math.round(weight * 24000 * (0.7 + 0.6 * r()))
  const price = 255 + 80 * r()
  const revenue = hq ? 0 : round(qty * price)
  const pl = hq ? 0 : round(revenue * (0.035 + 0.025 * r()) * (kind === "budget" ? 1.08 : 1))
  const fix = -round((hq ? 140000 : 40000 * weight + 12000) * (0.85 + 0.3 * r()))
  const ebitda = round(pl + fix + (hq ? 0 : 20000 * r()))
  const net = round(ebitda - round(revenue * 0.004))
  return { qty, revenue, pl, fix, ebitda, net }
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
      tyro_segmentgroups: JSON.stringify([{ parent: "Trading Co.", children: GROUP_CHILDREN }]),
      tyro_volumeton: null,
      tyro_revenueusd: null,
      tyro_plusd: null,
      tyro_fixcostusd: null,
      tyro_ebitdausd: null,
      tyro_tradebudgetusd: null,
      tyro_netplusd: null,
    })
    for (const kind of ["realized", "budget"]) {
      for (const { key } of fyMonths(fy)) {
        if (kind === "realized" && !isClosedMonth(key)) continue
        const segs = PNL_SEGMENTS.map(([s, , w]) => ({ s, ...segmentMonth(s, w, key, kind) }))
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

const LINES = [
  "volume", "netRevenue", "cogs", "grossProfit", "variableCosts", "contributionMargin", "totalFixed",
  "fixedExpenses", "emReflections", "holdingReflections", "depr", "ebit", "depreciationPlus", "ebitda",
  "financeIncome", "fxGain", "otherIncome", "ebt",
]

function statementValues(seg, w, key, budget) {
  const v = segmentMonth(seg, w, key, budget ? "budget" : "realized")
  const r = rng((key + seg).length * 7919 + (budget ? 13 : 0))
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
  const fxGain = budget ? 0 : round((r() - 0.5) * 60000)
  const otherIncome = budget ? 0 : round(r() * 40000)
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
    const segs = [["EM Total", null, false, null], ...PNL_SEGMENTS.map(([s, , w]) => [s, w, false, GROUP_CHILDREN.includes(s) ? "Trading Co.#group" : null]), ["Trading Co.#group", null, true, null]]
    const totals = {}
    PNL_SEGMENTS.forEach(([s, , w]) => (totals[s] = seriesFor(s, w)))
    const sumOf = (names) => {
      const keys = ["actualmonth", "budgetmonth", "actualytd", "budgetytd", "budgetnext", "budgetfy"]
      return Object.fromEntries(keys.map((k) => [k, Object.fromEntries(LINES.map((l) => [l, names.reduce((a, s) => a + (totals[s][k]?.[l] ?? 0), 0)]))]))
    }
    segs.forEach(([segId, , isGroup, parent], si) => {
      const vals = segId === "EM Total" ? sumOf(PNL_SEGMENTS.map((x) => x[0])) : isGroup ? sumOf(GROUP_CHILDREN) : totals[segId]
      const name = isGroup ? "Trading Co." : segId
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

let world = null
export function buildFinance() {
  world ??= (() => {
    const { planned, budget } = plansAndBudgets()
    return {
      mserp_tryaifixedcostlineentities: fixedCostLines(),
      mserp_tryaifixedcostprojectentities: planned,
      mserp_tryaimonthlybudgetplanningtableentities: budget,
      mserp_generaljournalaccountentrybientities: [],
      tyro_tradepnlmonths: pnlMonths(),
      tyro_tradepnlstatementlines: statementLines(),
    }
  })()
  return world
}

/* ── Power BI özetlerinin sahte karşılıkları (/api/trade/emBi*) ── */
function voyageEconomics() {
  const { voyages } = tradeWorld()
  return voyages.map(({ meta: m }) => {
    const key = new Date(m.exec).toISOString().slice(0, 7)
    const revenue = m.qtyT * m.cfr
    const expected = revenue - m.qtyT * m.fob - (m.term === "FOB" ? 0 : m.qtyT * m.freight) - m.qtyT * 4.2
    const realized = m.dischEnd < TODAY
    return { m, key, revenue, expected, realized, realPL: expected * (0.92 + 0.14 * R()) }
  })
}

export function emBiRealized(fyRaw) {
  const fy = Number(fyRaw) || FY_START
  const econ = voyageEconomics()
  const months = fyMonths(fy).map(({ key }) => {
    const here = econ.filter((e) => e.key === key)
    const sum = (f) => round(here.reduce((a, e) => a + f(e), 0))
    const budgetRow = buildFinance().tyro_tradepnlmonths.find((r) => r.tyro_name === `budget|${fyLabel(fy)}|${key}|*`)
    return {
      monthKey: key,
      projQtyTons: sum((e) => e.m.qtyT),
      projRevenueUsd: sum((e) => e.revenue),
      projPLUsd: sum((e) => e.expected),
      budgetUsd: round((budgetRow?.tyro_netplusd ?? 0) * 0.6),
      realQtyTons: sum((e) => (e.realized ? e.m.qtyT : 0)),
      realRevenueUsd: sum((e) => (e.realized ? e.revenue : 0)),
      realPLUsd: sum((e) => (e.realized ? e.realPL : 0)),
    }
  })
  return { fy, months, etlDate: new Date(TODAY - 6 * 3600000).toISOString(), fetchedAt: new Date().toISOString() }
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
        realQtyTons: e.realized ? e.m.qtyT : 0,
        realRevenueUsd: e.realized ? round(e.revenue) : 0,
        realPLUsd: e.realized ? round(e.realPL) : 0,
      }))
      .sort((a, b) => b.realPLUsd - a.realPLUsd),
    fetchedAt: new Date().toISOString(),
  }
}

export function fabricShipPlan() {
  const { voyages } = tradeWorld()
  return {
    rows: voyages.map(({ row }) => {
      const out = {}
      for (const [k, v] of Object.entries(row)) if (!k.includes("@OData")) out[k] = v
      return out
    }),
    etlDate: new Date(TODAY - 4 * 3600000).toISOString(),
    fetchedAt: new Date().toISOString(),
  }
}
