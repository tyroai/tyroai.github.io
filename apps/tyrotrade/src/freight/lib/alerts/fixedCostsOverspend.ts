import { fetchBudgetCosts, budgetMonthWindow } from "@/freight/lib/dataverse/budgetCosts";
import { fetchPlannedCosts } from "@/freight/lib/dataverse/plannedCosts";
import { fetchFixedCosts } from "@/freight/lib/dataverse/v2/fixedCostLines";
import {
  buildFixedCostsPnl,
  monthKeysBetween,
  isOverspent,
  hasPeriodBudget,
  type PnlSummary,
} from "@/freight/lib/selectors/fixedCostsPnl";
import { dataverseErrorKind } from "@/freight/lib/dataverseErrorKind";
import { scopeRowsByCostCenter, type AccessProfile } from "@/access";
import { ALERTS } from "@/lib/alertsPolicy";
import { severityTier, fingerprint } from "@/lib/alertsStore";
import { alertSection, fixedCostsBasePath } from "@/lib/fixedCostsLink";
import { rowsOfSection, type Section } from "@/freight/lib/dataverse/costCenters";

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  KURAL: Sabit Giderler'de bütçesini aşan maliyet merkezi
 * ═══════════════════════════════════════════════════════════════════════
 *
 * ⚠️ **UYARI KENDİ FORMÜLÜNÜ YAZMAZ.** Sayfanın kullandığı zincirin
 * BİREBİR aynısı çalışır: `scopeRowsByCostCenter` → `buildFixedCostsPnl`
 * → `isOverspent`. Uyarı kendi eşiğini hesaplasaydı bu, aynı rakamı yazan
 * yedinci yüzey olurdu ve ilk ayrışmada kullanıcı hangisine güveneceğini
 * bilemezdi (bkz. CLAUDE.md "ALTI yüzey aynı kolon kümesini yazar").
 *
 * ⚠️ **PLAN SATIRLARI DA ÇEKİLİR** (istek üzerine): sayfanın Bütçe vs
 * Gerçekleşen sekmesindeki fark `bütçe − planlanan − gerçekleşen` ve
 * kullanıcı uyarıda "sayfada gördüğü rakamın AYNISINI" istedi. Planı
 * atlamak daha ucuz olurdu ama iki farklı tutar üretirdi.
 *
 * ⚠️ **KAPSAM HAM ADDA UYGULANIR** — `scopeRowsByCostCenter` kanonik
 * birleştirmeden ÖNCE çalışmak zorunda (politika ham adla yazılı,
 * `buildFixedCostsPnl` düğümü kanonik adla kuruyor).
 *
 * ⚠️ **"SORAMADIK ≠ AŞIM YOK".** Üç çekimden biri düşerse hiçbir uyarı
 * ÜRETİLMEZ ve durum `error` olarak yazılır. Bütçe okunamadığında sıfır
 * bütçe okunur ve HER merkez aşımda görünürdü — o sahne sahada bir kez
 * yaşandı (bkz. CLAUDE.md "Bütçe sorgusundaki 403").
 */

export interface AlertItem {
  ruleId: string;
  fingerprint: string;
  subject: string;
  period: string;
  severity: 1 | 2 | 3 | 4;
  /** Dönemde bütçe satırı var mı — uyarının METNİNİ bu seçer. */
  hasBudget: boolean;
  budgetUsd: number;
  /**
   * ⚠️ **PLAN CÜMLEYE GİRMEK ZORUNDA.** Fark `bütçe − planlanan −
   * gerçekleşen`; bir tur metin yalnız bütçe ile gerçekleşeni yazıyordu
   * ve planı olan her merkezde cümle KENDİ İÇİNDE TUTMUYORDU
   * ("bütçe 24.000, gerçekleşen 41.000 — aşım 22.000").
   */
  plannedUsd: number;
  actualUsd: number;
  overrunUsd: number;
  /** ⚠️ Bütçe yoksa `null`: paydası olmayan bir oran yok, "%0 aşım" yalan. */
  overrunPct: number | null;
  to: string;
  /** Uyarının bölümü (`sectionOf`); eski kayıtlarda yok, o zaman merkezden çıkarılır (`alertSection`). */
  section?: Section;
}

export interface AlertsResult {
  status: "ok" | "error";
  period: string;
  items: AlertItem[];
  /**
   * ⚠️ **BÜTÇE PLANI HİÇ YOK** — "aşım yok" DEĞİL. Bkz. aşağıdaki gate.
   * Sayfa bunu ayrı bir boş durum olarak yazar; `items` boş kalır ama
   * "hiçbiri bütçesini aşmadı" cümlesi KURULMAZ.
   */
  budgetMissing?: boolean;
  /**
   * ⚠️ **TEŞHİS — EKRANA DEĞİL KONSOLA.** Üç sorgunun hangisinin baskın
   * olduğu ÖLÇÜLMEDEN bilinmiyordu ve "hangi turu kısaltalım" sorusu
   * tahminle cevaplanamaz (`warmStart`ın Aşama 0'ıyla aynı gerekçe).
   * Süreler ms, `scannedVouchers` o aydaki fiş başlığı sayısı — asıl
   * hacim şüphelisi o.
   */
  timings?: {
    budgetMs: number;
    plannedMs: number;
    actualMs: number;
    fetchMs: number;
    buildMs: number;
    totalMs: number;
    scannedVouchers: number;
    rows: { budget: number; planned: number; actual: number };
  };
  errorKind?: "permission" | "generic";
  errorMessage?: string;
}

export const RULE_ID = "fixed-costs.overspend";

/**
 * Değerlendirilecek AY.
 *
 * ⚠️ Ayın ilk günlerinde GEÇEN ay bakılır: ayın 2'sinde tam ayın
 * bütçesiyle iki günün harcamasını kıyaslamak hiçbir şey söylemez ve o
 * tarihte asıl haber yeni KAPANMIŞ ayın sonucudur. Eşik politikada
 * (`closingWindowDays`).
 */
export function alertMonthRange(now: Date): { from: string; to: string } {
  const closing = now.getDate() <= ALERTS.closingWindowDays;
  const y = now.getFullYear();
  const m = now.getMonth() - (closing ? 1 : 0);
  const start = new Date(y, m, 1);
  const end = new Date(y, m + 1, 0);
  const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { from: iso(start), to: iso(end) };
}

/** ⚠️ Yalnız BÜTÇESİ OLAN merkezde çağrılır; bütçesizde kademe TUTARDAN gelir. */
function tierOf(overrunUsd: number, budgetUsd: number): 1 | 2 | 3 | 4 {
  // Kademe ORANDAN gelir: 1.000 dolarlık bütçenin 900 dolar aşılması,
  // 900.000'lik bütçenin 900 dolar aşılmasıyla aynı haber değil.
  // ⚠️ Guard bugün ulaşılamaz (tek çağrı yeri `hasBudget` ile korunuyor) ama
  // DURUYOR: onsuz bir gün ikinci bir çağrı yeri açıldığında `Infinity`
  // sessizce en üst kademeye düşerdi.
  const r = budgetUsd > 0 ? overrunUsd / budgetUsd : Number.POSITIVE_INFINITY;
  if (r <= 0.1) return 1;
  if (r <= 0.25) return 2;
  if (r <= 0.5) return 3;
  return 4;
}

/**
 * ⚠️ **SEÇİCİDEN UYARIYA ÇEVİREN SAF ADIM — AĞ YOK.** `evaluateOverspend`
 * üç sorgu attığı için sınanamıyordu; hüküm, alt sınır, kademe ve parmak
 * izi bu fonksiyondadır ve ölçüm bunu ÇAĞIRIR. İkinci bir kopya yazılsaydı
 * sınanan şey üretimde koşan şey olmazdı.
 */
export function itemsFromPnl(pnl: PnlSummary, period: string, section: Section = "trade"): AlertItem[] {
  // ⚠️ **"SORAMADIK ≠ AŞIM YOK"UN İKİNCİ YARISI.** Yukarıdaki `try/catch`
  // yalnız FIRLATAN bir sorguyu yakalar. Bütçe sorgusu 200 dönüp SIFIR
  // SATIR verdiğinde hata yoktur: `buildFixedCostsPnl` her merkeze 0 bütçe
  // yazar ve harcaması olan HER merkez `varianceUsd < 0` olur — yani
  // kullanıcı tek bir açılışta 11 uyarıyla birden kesilir ve hiçbiri
  // gerçek bir aşım değildir. Seçici bunu zaten `budgetMissing` ile
  // biliyor (sayfa ve sunum da öyle yazıyor); kural da ona bakmak zorunda.
  //
  // ⚠️ Gerçekçi tetikleyici: bütçe entity'si bugün TEK mali dönem taşıyor
  // (444 satır, FY 2026-2027). Yeni mali yılın ilk ayında, finans planı
  // yüklemeden önce, sorgu hatasız ve boş döner.
  if (pnl.budgetMissing) return [];

  const items: AlertItem[] = [];
  for (const c of pnl.centers) {
    if (!isOverspent(c)) continue;
    const overrun = -c.varianceUsd;
    // ⚠️ Alt sınır bir YARGIdır (politika): 200 dolarlık bütçenin 30 dolar
    // aşılması %15'tir ama kimseyi kesmeye değmez.
    if (overrun < ALERTS.minAbsUsd) continue;
    // `hasPeriodBudget`: 0,01 gibi yer tutucu bütçeler "bütçesiz" sayılır
    // (yüzde kuralıyla aynı). Eksi bütçe de bütçesiz kalır (`> 0`).
    const hasBudget = c.periodBudgetUsd > 0 && hasPeriodBudget(c.periodBudgetUsd);
    // ⚠️ Bütçesizde kademe TUTARDAN gelir. Oran dalı `budget = 0`da her
    // zaman en üst kademeye çıkardı, yani 1.100 dolarlık bütçesiz bir
    // gider 250 binlik bir aşımla aynı kırmızıyı alırdı.
    const severity = hasBudget
      ? tierOf(overrun, c.periodBudgetUsd)
      : ((severityTier(overrun) + 1) as 1 | 2 | 3 | 4);
    // Aynı merkez iki bölümde olabilir (TUSA'nın HQ - SHARED COSTS'u): tyroEnergy'nin, kendisi
    // Energy merkezi OLMAYAN uyarısı ayrı izle tutulur. Energy merkezlerinin izi eskisi gibi kalır.
    const key = section === "energy" && alertSection(c.costCenter) !== "energy" ? `energy:${c.costCenter}` : c.costCenter;
    items.push({
      ruleId: RULE_ID,
      // ⚠️ Merkez KANONİK adıyla adreslenir: `expandRenames` eski ve yeni
      // adı birden taşıyor, ham adla iki ayrı uyarı doğardı.
      subject: c.costCenter,
      period,
      severity,
      hasBudget,
      budgetUsd: c.periodBudgetUsd,
      plannedUsd: c.projectedUsd,
      actualUsd: c.actualUsd,
      overrunUsd: overrun,
      overrunPct: hasBudget ? (overrun / c.periodBudgetUsd) * 100 : null,
      to: fixedCostsBasePath(section),
      section,
      fingerprint: fingerprint(RULE_ID, key, period, severityTier(overrun)),
    });
  }
  items.sort((a, b) => b.overrunUsd - a.overrunUsd);
  return items;
}

export async function evaluateOverspend(
  access: AccessProfile,
  now: Date,
): Promise<AlertsResult> {
  const range = alertMonthRange(now);
  const win = budgetMonthWindow(range.from, range.to);
  const period = win.from.slice(0, 7);

  const t0 = performance.now();
  const ms = { budget: 0, planned: 0, actual: 0 };
  const timed = <T,>(k: keyof typeof ms, p: Promise<T>): Promise<T> =>
    p.then((v) => {
      ms[k] = Math.round(performance.now() - t0);
      return v;
    });

  let budget, planned, actual;
  try {
    // ⚠️ ÜÇÜ PARALEL — sıralı beklemek süreleri toplardı. Emsal
    // `FixedCostsPage.handlePresentation`.
    [budget, planned, actual] = await Promise.all([
      timed("budget", fetchBudgetCosts(win.from, win.to)),
      timed("planned", fetchPlannedCosts(win.from, win.to)),
      // ⚠️ `skipParties`: uyarı `party` alanına hiç bakmıyor ve o tur
      // ayda ~30-60 istek (bkz. fetchFixedCosts'taki not).
      timed("actual", fetchFixedCosts(win.from, win.to, undefined, "invoice", { skipParties: true })),
    ]);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      status: "error",
      period,
      items: [],
      errorKind: dataverseErrorKind(message) === "permission" ? "permission" : "generic",
      errorMessage: message,
    };
  }

  const fetchMs = Math.round(performance.now() - t0);
  const budgetRows = scopeRowsByCostCenter(budget.rows, access);
  const plannedRows = scopeRowsByCostCenter(planned.rows, access);
  const actualRows = scopeRowsByCostCenter(actual.rows, access);

  // Trade ve tyroEnergy ayrı hesaplanır: aynı merkez iki bölümde olabilir (`sectionOf`), toplamları
  // birbirine karışmamalı. Sayfa da aynı ayrımı yapar.
  const months = monthKeysBetween(win.from, win.to);
  const pnlOf = (section: Section) =>
    buildFixedCostsPnl(
      rowsOfSection(budgetRows, section),
      rowsOfSection(actualRows, section),
      months,
      undefined,
      rowsOfSection(plannedRows, section),
    );
  const pnl = pnlOf("trade");
  const items = [...itemsFromPnl(pnl, period, "trade"), ...itemsFromPnl(pnlOf("energy"), period, "energy")].sort(
    (a, b) => b.overrunUsd - a.overrunUsd,
  );
  const totalMs = Math.round(performance.now() - t0);
  return {
    status: "ok",
    period,
    items,
    budgetMissing: pnl.budgetMissing,
    timings: {
      budgetMs: ms.budget,
      plannedMs: ms.planned,
      actualMs: ms.actual,
      fetchMs,
      buildMs: totalMs - fetchMs,
      totalMs,
      scannedVouchers: actual.scannedVouchers,
      rows: { budget: budgetRows.length, planned: plannedRows.length, actual: actualRows.length },
    },
  };
}
