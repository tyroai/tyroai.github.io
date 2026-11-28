/**
 * Sabit Giderler — AYLIK BÜTÇE PLANI veri katmanı.
 *
 * `fixedCosts.ts`'in kardeşidir, EKİ değil: o gerçekleşen fiş hareketlerini
 * okur, bu bütçe planını. Kapsam listeleri (25 şirket, 4 kategori, 36
 * maliyet merkezi) ORADAN import edilir — iki yerde durursa gerçekleşen ile
 * bütçe sessizce ayrışır ve P&L'in FARKI yanlış çıkar; bu işin en pahalı
 * olası hatasıdır.
 *
 * Kaynak: `mserp_tryaimonthlybudgetplanningtableentities`, operations-tyro
 * ortamı (freight sayfalarının okuduğu ortamın ta kendisi). Ek token yok.
 *
 * ─── ⚠️ ALAN ADI TUZAĞI ───────────────────────────────────────────────────
 * `mserp_annualbudgetamount` adı "annual" der ama İÇERİĞİ O AYIN tutarıdır.
 * Yıllık olan `mserp_tryannualbudgetplanning_annualbudgetamount`'tır ve o da
 * planın HER AYLIK SATIRINDA tekrar eder — Σ ile toplamak 12 katı üretir.
 * Ölçüldü (2026-08-25, canlı ortam, aggregate FetchXML): 37 plan satırının
 * HEPSİNDE Σ(aylık) = yıllık, kuruşuna kadar (ör. HQ - FINANCE ·
 * DANISMANLIK/MÜŞAVİR → 12 ay toplamı 65.944 = yıllık 65.944).
 * TS alan adları bu belirsizliği tip düzeyinde öldürür:
 * `monthlyBudgetUsd` / `annualBudgetUsd`.
 *
 * ─── PARA BİRİMİ ──────────────────────────────────────────────────────────
 * Entity'de para birimi alanı YOKTUR (tüm alanlar okundu: 17 alan, hiçbiri
 * currency değil). Tutarlar USD kabul edilir — gerçekleşen taraf
 * `mserp_reportingcurrencyamount` (RPB = USD) okuyor ve karşılaştırmanın
 * anlamlı olması için ikisinin aynı para biriminde olması şart. Büyüklükler
 * de bunu doğruluyor (FY 2026-2027 toplam bütçe 3.462.332 ≈ 288 bin/ay;
 * aynı kapsamdaki gerçekleşen aylık toplamla aynı mertebede — TRY olsaydı
 * ~40 kat sapardı). Karar arayüzde de yazılır: `fc.budget.subtitle`.
 *
 * ─── KAPSAM (ölçüldü, 2026-08-25) ────────────────────────────────────────
 * 444 satır = 37 plan × 12 ay. Mali dönem: yalnız 2026-2027.
 * Şirket: 444/444 `dtrk` — plan MERKEZΪ olarak DTRK altında tutuluyor.
 * Maliyet merkezi: 11 tane, HEPSİ `REPORT_COST_CENTERS` içinde.
 * Kategori: 4 tane, `EXPENSE_CATEGORIES` ile BİREBİR aynı yazım.
 */
import { CATEGORY_SET, COMPANY_CODES_UPPER } from "@/freight/lib/definitions/definitionsState";
import { getDataverseClient } from "@/freight/lib/dataverse";
import type { DataverseClient } from "@/freight/lib/dataverse/client";
import {
  REPORT_COMPANIES,
  REPORT_COST_CENTERS,
  clampRange,
  futureMaxIso,
  inFilter,
  loadCompanyNames,
  toIsoDate,
} from "@/freight/lib/dataverse/fixedCosts";
import { isRetiredCostCenter } from "@/freight/lib/dataverse/costCenters";
import { EXPENSE_CATEGORIES } from "@/freight/data/expenseAccounts";
// Anahtar normalizasyonu saf seçicinin de kullandığı yerden gelir —
// iki taraf aynı fonksiyonu çalıştırmazsa eşleşme sessizce bozulur.
import { normKey } from "@/freight/lib/keyNorm";

export { normKey };

const BUDGET_SET = "mserp_tryaimonthlybudgetplanningtableentities";

/** Kapsam süzgeçleri sunucuda da uygulanıyor; bunlar istemcideki
 *  belt-and-braces kontrolü (sanal entity süzgeci sessizce genişlerse
 *  rapor kapsam dışına taşmasın). */
/* Tanımlar yüklenince yerinde dolan kümeler (modül yüklenirken türetilmez; o an boşturlar). */
const COMPANY_SET_UPPER = COMPANY_CODES_UPPER;

/* ─────────── Satır tipi ─────────── */

export interface BudgetCostRow {
  /** `mserp_trydataareaid`, BÜYÜK harfe çevrilmiş — gerçekleşen tarafta
   *  `FixedCostRow.companyCode` de büyük. */
  companyCode: string;
  companyName: string;
  /** D02_MALIYETMERKEZI — "HQ - FINANCE". */
  costCenter: string;
  /** "DANISMANLIK/MÜŞAVİR" — `EXPENSE_CATEGORIES` ile aynı yazım. */
  category: string;
  /** "2026-07" — `mserp_fiscalperioddate`'in UTC parçalarından. */
  monthKey: string;
  /** Mali yıl etiketi — "2026-2027". */
  fiscalPeriod: string;
  /**
   * ⚠️ Kaynak alan `mserp_annualbudgetamount` ve adı "annual" diyor ama
   * içeriği O AYIN tutarıdır. Adı burada düzeltiliyor ki ileride okuyan
   * biri alan adına bakıp yanlış toplamasın.
   */
  monthlyBudgetUsd: number;
  /**
   * ⚠️ `mserp_tryannualbudgetplanning_annualbudgetamount`. Bu değer aynı
   * planın HER AYLIK SATIRINDA tekrar eder — Σ ile toplamak yıllık bütçeyi
   * 12 katına çıkarır. Toplama YALNIZCA `sumAnnualBudget()` ile yapılır.
   */
  annualBudgetUsd: number;
}

export interface BudgetCostsResult {
  rows: BudgetCostRow[];
  fetchedAt: number;
}

/* ─────────── Ay penceresi ─────────── */

export interface BudgetWindow {
  /** Yuvarlanmış pencerenin ilk günü (ilk ayın 1'i). */
  from: string;
  /** Yuvarlanmış pencerenin son günü (son ayın son günü). */
  to: string;
  /** Sorgu sınırı — ilk ayın 1'i. */
  firstMonthStart: string;
  /** Sorgu sınırı — son ayın 1'i (damga ay başıdır). */
  lastMonthStart: string;
  /** Pencere TAM OLARAK tek takvim ayı mı — başlıklar buna göre değişir. */
  singleMonth: boolean;
}

/**
 * Bütçe AY BAZINDA planlanır (`mserp_fiscalperioddate` = ayın 1'i, UTC gece
 * yarısı), üst filtre ise GÜN bazlıdır. Pencere aya yuvarlanır ve yuvarlanmış
 * hâli kullanıcıya YAZILIR (`fc.budget.snapped`) — yazılmazsa 15–20 Temmuz
 * seçen kullanıcı tam ayın bütçesini görür ve bunu bilmez.
 *
 * `toIsoDate` yerel saatle biçimlendirir; `toISOString` ayın ilk gününü bir
 * önceki aya düşürebiliyor (negatif ofset).
 */
export function budgetMonthWindow(
  rawFrom: string,
  rawTo: string,
  /** İleri tarihe izin verilen sekmede (Bütçe) üst sınır bugünün ötesine
   *  taşınır; plan gelecek ayları da taşıyor. */
  maxIso?: string,
): BudgetWindow {
  const c = clampRange(rawFrom, rawTo, maxIso);
  const a = new Date(`${c.from}T00:00:00`);
  const b = new Date(`${c.to}T00:00:00`);
  const firstMonthStart = new Date(a.getFullYear(), a.getMonth(), 1);
  const lastMonthStart = new Date(b.getFullYear(), b.getMonth(), 1);
  const lastMonthEnd = new Date(b.getFullYear(), b.getMonth() + 1, 0);
  return {
    from: toIsoDate(firstMonthStart),
    to: toIsoDate(lastMonthEnd),
    firstMonthStart: toIsoDate(firstMonthStart),
    lastMonthStart: toIsoDate(lastMonthStart),
    singleMonth: firstMonthStart.getTime() === lastMonthStart.getTime(),
  };
}

/** "2026-07" → "Tem 26" / "Jul 26". Ay adı diller arası kısaltmada
 *  `Intl`'e bırakılır; yıl iki hane, tablo dar. */
export function monthLabel(monthKey: string, locale: string): string {
  const [y, m] = monthKey.split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  const name = new Intl.DateTimeFormat(locale, { month: "short" }).format(d);
  return `${name} ${String(y).slice(2)}`;
}

/* ─────────── Çekim ─────────── */

interface RawBudgetRow {
  /** Şirket kodu DÜZ METİN olarak. Lookup olan `mserp_dataareaid`
   *  bilinçli olarak okunmuyor — bkz. `BUDGET_SELECT` başlığı. */
  mserp_trydataareaid?: string | null;
  mserp_costcenter?: string | null;
  mserp_ledgercategory?: string | null;
  mserp_fiscalperioddate?: string | null;
  mserp_annualbudgetamount?: number | null;
  mserp_tryannualbudgetplanning_annualbudgetamount?: number | null;
  mserp_tryannualbudgetplanning_fiscalperiod?: string | null;
}

/** `2026-07-01T00:00:00Z` → `2026-07`. UTC parçalarından okunur: damga
 *  midnight-UTC ve yerel `getMonth()` negatif ofsette bir gün geri sarabilir
 *  (aynı gerekçe `segmentBudget.ts`'te de yazılı). */
function monthKeyOf(stamp: string): string {
  const t = Date.parse(stamp);
  if (Number.isNaN(t)) return "";
  const d = new Date(t);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Eşleşmeyen anahtarlar bir kez konsola yazılır — sessizce ayrı satır
 *  üretmek raporu bozar, ama her satırda uyarmak konsolu boğar. */
const warnedOnce = new Set<string>();
function warnOnce(msg: string): void {
  if (warnedOnce.has(msg)) return;
  warnedOnce.add(msg);
  console.warn(`[budgetCosts] ${msg}`);
}

/**
 * ⚠️ `mserp_dataareaid` BİLEREK YOK.
 *
 * O alan bir LOOKUP'tır (satırda karşılığı `_mserp_dataareaid_id_value`)
 * ve hedefi `cdm_company`. Okuma istemcimiz her istekte
 * `Prefer: odata.include-annotations="…FormattedValue"` gönderiyor
 * (`realClient.ts`), yani Dataverse lookup'ın GÖRÜNEN ADINI üretmek için
 * hedef tabloyu okumaya çalışıyor — ve kullanıcının rolünde
 * `prvReadcdm_company` yoksa TÜM sorgu 403 ile düşüyor. Sahada tam olarak
 * bu görüldü (2026-08-26): gerçekleşen taraf sorunsuz, bütçe 403.
 *
 * `mserp_trydataareaid` aynı şirket kodunu DÜZ METİN olarak taşıyor
 * (ölçüldü: 444/444 satır dolu, sunucu tarafı süzme de çalışıyor), yani
 * ek bir tabloya hiç dokunmadan aynı bilgi alınıyor. Bu projeksiyonda
 * artık HİÇBİR lookup yok.
 */
const BUDGET_SELECT = [
  "mserp_trydataareaid",
  "mserp_costcenter",
  "mserp_ledgercategory",
  "mserp_fiscalperioddate",
  "mserp_annualbudgetamount",
  "mserp_tryannualbudgetplanning_annualbudgetamount",
  "mserp_tryannualbudgetplanning_fiscalperiod",
].join(",");

/** `In()` yerine `or` zinciri — süzgeç reddedilirse kullanılır. */
function fallbackFilter(win: BudgetWindow): string {
  const companies = REPORT_COMPANIES.map((c) => `mserp_trydataareaid eq '${c}'`).join(" or ");
  const categories = EXPENSE_CATEGORIES.map(
    (c) => `mserp_ledgercategory eq '${c.replace(/'/g, "''")}'`,
  ).join(" or ");
  return [
    `mserp_fiscalperioddate ge ${win.firstMonthStart}T00:00:00Z`,
    `mserp_fiscalperioddate le ${win.lastMonthStart}T00:00:00Z`,
    `(${companies})`,
    `(${categories})`,
  ].join(" and ");
}

async function listWithFilterFallback(
  client: DataverseClient,
  primary: string,
  fallback: string,
) {
  try {
    return await client.listAll<RawBudgetRow>(BUDGET_SET, {
      $select: BUDGET_SELECT,
      $filter: primary,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    warnOnce(`In() süzgeci reddedildi, or-zincirine düşülüyor: ${msg}`);
    return client.listAll<RawBudgetRow>(BUDGET_SET, {
      $select: BUDGET_SELECT,
      $filter: fallback,
    });
  }
}

export async function fetchBudgetCosts(
  rawFrom: string,
  rawTo: string,
  client: DataverseClient = getDataverseClient(),
): Promise<BudgetCostsResult> {
  /* ⚠️ Pencere BUGÜNDE kesilmez — bkz. `plannedCosts.ts`'teki aynı not.
     Bütçe de gelecek ayları taşıyor ve sunumun öngörü bölümü sonraki ayın
     bütçesini istiyor; varsayılan sınır o isteği sessizce bu aya çeviriyordu. */
  const win = budgetMonthWindow(rawFrom, rawTo, futureMaxIso());

  // Şirket ve kategori SUNUCUDA süzülür. `In()` burada doğru araç: ölçülen
  // 400 hatası (`fixedCosts.ts`'teki `companyFilter` yorumu) yalnızca
  // `In` + `mserp_documentdate eq null` coalesce'ine aitti; burada coalesce
  // yok, düz tarih aralığı var.
  //
  // MALİYET MERKEZİ sunucuya GİTMEZ: 36 değerin içinde `/`, `&` ve boşluk
  // var. Süzgeç istemcide ve gerçekleşen tarafla AYNI kümeden.
  const filter = [
    `mserp_fiscalperioddate ge ${win.firstMonthStart}T00:00:00Z`,
    `mserp_fiscalperioddate le ${win.lastMonthStart}T00:00:00Z`,
    inFilter("mserp_trydataareaid", REPORT_COMPANIES as readonly string[]),
    inFilter("mserp_ledgercategory", EXPENSE_CATEGORIES as readonly string[]),
  ].join(" and ");

  const [res, companyNames] = await Promise.all([
    // `In()` + tarih aralığı bu entity'de HİÇ denenmedi (uygulama bu tabloyu
    // ilk kez okuyor) ve F&O'nun sorgu çevirici hataları sanal entity'den
    // entity'ye değişiyor. Süzgeç reddedilirse `or` zincirine düşülür:
    // 25 + 4 = 29 terim, Dataverse'in 50'lik derinlik tavanının altında.
    // Sessiz geniş sonuç riski yok — istemci süzgeci ikisinde de çalışıyor.
    listWithFilterFallback(client, filter, fallbackFilter(win)),
    // Şirket adı kozmetiktir: çözülemezse kod gösterilir, rapor durmaz.
    loadCompanyNames(client).catch(() => new Map<string, string>()),
  ]);

  const rows: BudgetCostRow[] = [];
  for (const r of res.value) {
    const costCenter = normKey(r.mserp_costcenter ?? "");
    // Gerçekleşen tarafın süzgecinin BİREBİR aynısı.
    if (!REPORT_COST_CENTERS.has(costCenter)) continue;

    const category = normKey(r.mserp_ledgercategory ?? "");
    if (!CATEGORY_SET.has(category)) continue;

    // ⚠️ BÜYÜK harfe çevirmek ZORUNLU: bütçede "dtrk", gerçekleşende "DTRK".
    const companyCode = (r.mserp_trydataareaid ?? "").trim().toUpperCase();
    if (companyCode && !COMPANY_SET_UPPER.has(companyCode)) continue;

    const monthKey = monthKeyOf(r.mserp_fiscalperioddate ?? "");
    if (!monthKey) continue;
    // Emekli eski ad — gerçekleşen tarafın kuralının aynısı (`costCenters.ts`).
    if (isRetiredCostCenter(costCenter, monthKey)) continue;

    rows.push({
      companyCode,
      companyName: companyNames.get(companyCode) || companyCode,
      costCenter,
      category,
      monthKey,
      fiscalPeriod: (r.mserp_tryannualbudgetplanning_fiscalperiod ?? "").trim(),
      monthlyBudgetUsd: Number(r.mserp_annualbudgetamount ?? 0) || 0,
      annualBudgetUsd:
        Number(r.mserp_tryannualbudgetplanning_annualbudgetamount ?? 0) || 0,
    });
  }

  return { rows, fetchedAt: Date.now() };
}
