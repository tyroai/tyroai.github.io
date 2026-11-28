/**
 * Sabit Giderler — fiş hareketleri, tek entity'den (TRYAIFixedCostLineEntity).
 *
 * Eski yol üç aşamaydı (fiş başlığı → muhasebe satırı → karşı satırdan cari,
 * cari tablosu, taraf tablosu) ve bir ay için onlarca istek atıyordu. ERP view'ı
 * bunları birleştiriyor: satırda tarih, şirket, şirket adı, maliyet merkezi ve
 * cari adı hazır geliyor. Ay başına tek istek.
 *
 * Kurallar değişmedi ve eskisinin KENDİ fonksiyonlarından okunur: hesap
 * kataloğu, virman/yansıtma metni ve istisnaları, elle çıkarılan ve eklenen
 * fişler, iştirakin merkezi, emekli merkez, kapsamdaki merkezler.
 */
import { getDataverseClient } from "@/freight/lib/dataverse"
import type { DataverseClient } from "@/freight/lib/dataverse/client"
import { EXPENSE_ACCOUNT_MAP, EXPENSE_ACCOUNT_PREFIXES } from "@/freight/data/expenseAccounts"
import { SUBSIDIARY_COST_CENTER } from "@/freight/data/subsidiaryAccounts"
import { isExcludedVoucherLine } from "@/freight/data/excludedVouchers"
import { INCLUDED_VOUCHERS, includedVoucherCostCenter } from "@/freight/data/includedVouchers"
import { isRetiredCostCenter } from "../costCenters"
import { excludesByText, fetchPrepaidTransferIds } from "../transactionTextRule"
import {
  REPORT_COMPANIES,
  REPORT_COST_CENTERS,
  dayDiff,
  monthSlices,
  type DateBasis,
  type FetchProgress,
  type FixedCostRow,
  type FixedCostsResult,
} from "../fixedCosts"
import { V2 } from "./entities"
import { dvViaApi } from "@/lib/dvTransport"

interface LineRow {
  mserp_company?: string
  mserp_companyname?: string
  mserp_mainaccountid?: string
  mserp_voucher?: string
  mserp_transactiontext?: string
  mserp_documentdate?: string | null
  mserp_accountingdate?: string | null
  mserp_vouchercreateddatetime?: string | null
  mserp_vouchercreatedby?: string | null
  mserp_costcenter?: string | null
  mserp_partyname?: string | null
  mserp_partycode?: string | null
  mserp_reportingcurrencyamount?: number | null
  mserp_generaljournalentry_bigint?: number | string
}

const SELECT = [
  "mserp_company",
  "mserp_companyname",
  "mserp_mainaccountid",
  "mserp_voucher",
  "mserp_transactiontext",
  "mserp_documentdate",
  "mserp_accountingdate",
  "mserp_vouchercreateddatetime",
  "mserp_vouchercreatedby",
  "mserp_costcenter",
  "mserp_partyname",
  "mserp_partycode",
  "mserp_reportingcurrencyamount",
  "mserp_generaljournalentry_bigint",
].join(",")

/** Şirket süzgeci `or` zinciri: `In(...)` tarih coalesce'iyle aynı süzgeçte
 *  F&O çeviricisinde 400 veriyor (eski yolda ölçülen tuzak). */
const companiesFilter = () => "(" + REPORT_COMPANIES.map((c) => `mserp_company eq '${c}'`).join(" or ") + ")"

/* Elle eklenen fiş şirket zincirine `(şirket and fiş)` diye girince F&O'nun planı çöküyor: aynı satırlar
   2-4 sn yerine ~30 sn (ölçüm: docs/integrations/ara-servis.md → "Sabit gider sorgusu"). Bu yüzden ayrı ve
   küçük bir sorgu. Şirketi zaten raporda olan fiş ana sorguyla gelir, ikinci kez sorulmaz. */
function includedFilter(): string | null {
  const inReport = new Set(REPORT_COMPANIES.map((c) => c.toLowerCase()))
  const extra = INCLUDED_VOUCHERS.filter((v) => !inReport.has(v.company.toLowerCase()))
  if (!extra.length) return null
  return "(" + extra.map((v) => `(mserp_company eq '${v.company}' and mserp_voucher eq '${v.voucher}')`).join(" or ") + ")"
}

const accountsFilter = () =>
  "(" + EXPENSE_ACCOUNT_PREFIXES.map((p) => `startswith(mserp_mainaccountid,'${p}')`).join(" or ") + ")"

/* Merkez kapsamı SORGUDA DEĞİL, satır gelince `centerOf` ile süzülür. Hesap öneklerinin `startswith`
   koşuluyla merkez listesinin `In` koşulu aynı sorguda birleşince F&O'nun planı çöküyor: ölçümde
   tam sorgu her denemede 45-93 sn, merkez koşulu çıkınca çoğunlukla 5-18 sn; dönen satır
   %40-70 fazla ama sonuç birebir aynı (ölçüm: docs/integrations/ara-servis.md → "Sabit gider sorgusu").
   Önceki ölçümde (hesap öneki yokken) tersi görülmüştü; F&O planı sorgunun bütününe göre değişiyor. */

function dateFilter(from: string, to: string, basis: DateBasis): string {
  const lo = `${from}T00:00:00Z`
  const hi = `${to}T23:59:59Z`
  return basis === "created"
    ? `(mserp_vouchercreateddatetime ge ${lo} and mserp_vouchercreateddatetime le ${hi})`
    : `((mserp_documentdate ge ${lo} and mserp_documentdate le ${hi}) or ` +
        `(mserp_documentdate eq null and mserp_accountingdate ge ${lo} and mserp_accountingdate le ${hi}))`
}

const DAY_MS = 86_400_000
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10)

/** Gün aralığını ikiye böler; tek günse `null`. */
export function splitRange(from: string, to: string): [[string, string], [string, string]] | null {
  const a = Date.parse(`${from}T00:00:00Z`)
  const b = Date.parse(`${to}T00:00:00Z`)
  const days = Math.round((b - a) / DAY_MS)
  if (!(days >= 1)) return null
  const mid = a + Math.floor(days / 2) * DAY_MS
  return [[from, isoDay(mid)], [isoDay(mid + DAY_MS), to]]
}

/** Ay dilimini en çok `days` günlük parçalara böler (ara servisin süre sınırına sığsın). */
export function chunkRange(from: string, to: string, days: number): Array<{ from: string; to: string }> {
  const out: Array<{ from: string; to: string }> = []
  let a = Date.parse(`${from}T00:00:00Z`)
  const end = Date.parse(`${to}T00:00:00Z`)
  while (a <= end) {
    const b = Math.min(a + (days - 1) * DAY_MS, end)
    out.push({ from: isoDay(a), to: isoDay(b) })
    a = b + DAY_MS
  }
  return out
}

// Bu sanal tablo F&O'da yavaş ve tutarsız: tam ay tek istekte 60-95 sn, 20 gün 17-47 sn, tek gün
// ~10 sn (ölçüm: docs/integrations/ara-servis.md); ara servis bir isteğe ~42 sn tanır (504). Bu yüzden ay baştan
// FIXED_COST_CHUNK_DAYS günlük dilimlerle sorulur; yine de süre aşılırsa dilim ikiye bölünür.
const FIXED_COST_CHUNK_DAYS = 5
/** Bir dilimin (ay) tipik süresi; yüzde tahmininin eğrisi buna göre (ölçüm: çoğunlukla 5-18 sn). */
const TYPICAL_SLICE_MS = 8000
async function fetchScoped(
  client: DataverseClient,
  from: string,
  to: string,
  basis: DateBasis,
  scope: string,
): Promise<LineRow[]> {
  try {
    const res = await client.listAll<LineRow>(V2.fixedCostLine, {
      $select: SELECT,
      $filter: `${dateFilter(from, to, basis)} and ${scope} and ${accountsFilter()}`,
    })
    return res.value
  } catch (err) {
    const halves = (err as { status?: number })?.status === 504 ? splitRange(from, to) : null
    if (!halves) throw err
    const [left, right] = await Promise.all(halves.map(([f, t]) => fetchScoped(client, f, t, basis, scope)))
    return [...left, ...right]
  }
}

async function fetchSlice(client: DataverseClient, from: string, to: string, basis: DateBasis): Promise<LineRow[]> {
  const included = includedFilter()
  const [main, extra] = await Promise.all([
    fetchScoped(client, from, to, basis, companiesFilter()),
    included ? fetchScoped(client, from, to, basis, included) : Promise.resolve([]),
  ])
  return extra.length ? [...main, ...extra] : main
}

/** Satırın merkezi: dahil edilen fişin merkezi, iştirakin sabit merkezi ya da satırın kendisi. */
function centerOf(line: LineRow): string {
  const company = line.mserp_company ?? ""
  return (
    includedVoucherCostCenter(company, line.mserp_voucher ?? "") ??
    SUBSIDIARY_COST_CENTER[company.toLowerCase()] ??
    line.mserp_costcenter ??
    ""
  )
}

/** Satır → rapor satırı; kural dışında kalan satır için `null`. */
function toRow(line: LineRow, prepaid: ReadonlySet<string>): FixedCostRow | null {
  const account = line.mserp_mainaccountid ?? ""
  const meta = EXPENSE_ACCOUNT_MAP.get(account)
  if (!meta) return null
  const company = line.mserp_company ?? ""
  const voucher = line.mserp_voucher ?? ""
  const text = line.mserp_transactiontext ?? ""
  const headerId = String(line.mserp_generaljournalentry_bigint ?? "")
  if (excludesByText(text, voucher, prepaid.has(headerId))) return null
  if (isExcludedVoucherLine(company, voucher, meta.category)) return null
  const costCenter = centerOf(line)
  if (!REPORT_COST_CENTERS.has(costCenter)) return null
  const invoiceDate = (line.mserp_documentdate || line.mserp_accountingdate || "").slice(0, 10)
  if (isRetiredCostCenter(costCenter, invoiceDate)) return null
  const createdDate = (line.mserp_vouchercreateddatetime || "").slice(0, 10)
  const companyCode = company.toUpperCase()
  return {
    companyCode,
    companyName: line.mserp_companyname || companyCode,
    account,
    category: meta.category,
    accountName: meta.name,
    voucher,
    description: text,
    invoiceDate,
    createdDate,
    dayDiff: dayDiff(invoiceDate, createdDate),
    createdBy: line.mserp_vouchercreatedby ?? "",
    costCenter,
    party: line.mserp_partyname || line.mserp_partycode || "",
    amountUsd: Number(line.mserp_reportingcurrencyamount ?? 0),
  }
}

export async function fetchFixedCostsV2(
  from: string,
  to: string,
  onProgress?: (p: FetchProgress) => void,
  basis: DateBasis = "invoice",
): Promise<FixedCostsResult> {
  const client = getDataverseClient()
  // Dilim yalnız ara servis yolunda (süre sınırı var). Doğrudan yolda ay tek istek: F&O aynı kişinin
  // eşzamanlı ağır sorgularını sıraya soktuğu için bölmek toplamı uzatıyor (ölçüm: ara-servis.md).
  const slices = dvViaApi()
    ? monthSlices(from, to).flatMap((s) => chunkRange(s.from, s.to, FIXED_COST_CHUNK_DAYS))
    : monthSlices(from, to)
  const lines: LineRow[] = []
  let done = 0
  const vouchers = () => new Set(lines.map((l) => String(l.mserp_generaljournalentry_bigint ?? ""))).size
  // Yüzde hiç geri gitmez; gerçek adım (dilim bitti) tahminin önüne geçer.
  let shown = 0
  const report = (ratio: number, phase: FetchProgress["phase"], rows: number) => {
    shown = Math.max(shown, Math.min(1, ratio))
    onProgress?.({ ratio: shown, rows, phase, slicesDone: done, sliceCount: slices.length, scannedVouchers: vouchers() })
  }
  // Ay tek istek: bitene kadar ölçülecek ara adım yok, yüzde "0"da takılıp belirsiz dönüyordu. Süren
  // dilimin payı geçen süreden tahmin edilir (tipik süre `TYPICAL_SLICE_MS`, eğri sınıra yaklaşır ama
  // ulaşmaz); dilim bitince gerçek değere geçer.
  let since = Date.now()
  let phaseNow: FetchProgress["phase"] = "scan"
  let floor = 0
  let span = 0.9
  const ticker = setInterval(() => {
    const est = 1 - Math.exp(-(Date.now() - since) / TYPICAL_SLICE_MS)
    const ratio = phaseNow === "scan" ? ((done + 0.9 * est) / Math.max(1, slices.length)) * span : floor + span * 0.9 * est
    report(ratio, phaseNow, lines.length)
  }, 250)
  report(0, "scan", 0)
  // Ay dilimleri sınırlı eşzamanlılıkla (eski yolun dört işçisi): bir yıl
  // seçildiğinde ilerleme her ay bitişinde güncellenir.
  const queue = [...slices]
  const worker = async () => {
    for (let s = queue.shift(); s; s = queue.shift()) {
      lines.push(...(await fetchSlice(client, s.from, s.to, basis)))
      done += 1
      since = Date.now()
      report((done / Math.max(1, slices.length)) * 0.9, "scan", lines.length)
    }
  }
  try {
    await Promise.all(Array.from({ length: Math.min(4, slices.length) }, worker))
  } catch (err) {
    clearInterval(ticker)
    throw err
  }
  // Peşin gider sorgusu: %90'dan %99'a doğru aynı tahminle.
  since = Date.now()
  floor = 0.9
  span = 0.09
  phaseNow = "finalize"

  // Peşin ödenmiş giderden aktarılan virmanlar (bkz. `transactionTextRule.ts`).
  // Kapsam dışı merkezler peşin gider sorgusuna girmeden düşer (ana sorgu kapsamı taşımıyor).
  const scoped = lines.filter((l) => REPORT_COST_CENTERS.has(centerOf(l)))
  const prepaid = await fetchPrepaidTransferIds(
    client,
    scoped.map((l) => ({
      mserp_generaljournalentry_bigint: l.mserp_generaljournalentry_bigint,
      mserp_ledgeraccount: l.mserp_mainaccountid ?? "",
      mserp_text: l.mserp_transactiontext ?? "",
    })),
    { has: () => true },
  ).finally(() => clearInterval(ticker))
  const rows = scoped.map((l) => toRow(l, prepaid)).filter((r): r is FixedCostRow => r !== null)
  rows.sort(
    (a, b) =>
      a.category.localeCompare(b.category, "tr") ||
      a.companyName.localeCompare(b.companyName, "tr") ||
      a.voucher.localeCompare(b.voucher, "tr"),
  )
  report(1, "finalize", rows.length)
  return { rows, scannedVouchers: vouchers(), fetchedAt: Date.now() }
}

/** Uçuştaki çekimler: aynı dönemi soran ikinci çağıran (sayfa + aşım uyarısı) yeni istek atmaz. */
type Inflight = { promise: Promise<FixedCostsResult>; listeners: Set<(p: FetchProgress) => void>; last?: FetchProgress }
const inflight = new Map<string, Inflight>()

/**
 * Seçili dönemin fiş satırları, tek yol: sabit gider satır tablosu. Eski üç aşamalı yol (fiş başlığı,
 * satır, karşı taraf tabloları) yedek olarak dururdu; rollerde yalnız kullanılan tablolar kalsın diye
 * kaldırıldı. `opts` imza uyumu için.
 *
 * Aynı dönem için uçuşta istek varsa ona katılır: F&O aynı kişinin eş sorgularını sıraya soktuğu için
 * ikinci kopya beklemeyi ikiye katlıyordu (sayfa açılışı 54 sn yerine 119 sn; docs/features/sabit-giderler.md).
 */
export function fetchFixedCosts(
  from: string,
  to: string,
  onProgress?: (p: FetchProgress) => void,
  basis: DateBasis = "invoice",
  _opts?: { skipParties?: boolean },
): Promise<FixedCostsResult> {
  const key = `${from}..${to}..${basis}`
  let entry = inflight.get(key)
  if (!entry) {
    const created = { listeners: new Set() } as unknown as Inflight
    created.promise = fetchFixedCostsV2(from, to, (p) => {
      created.last = p
      created.listeners.forEach((fn) => fn(p))
    }, basis).finally(() => inflight.delete(key))
    inflight.set(key, created)
    entry = created
  }
  if (onProgress) {
    entry.listeners.add(onProgress)
    if (entry.last) onProgress(entry.last)
  }
  return entry.promise
}
