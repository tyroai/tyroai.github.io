/**
 * Sabit Giderler P&L — bütçe ile gerçekleşenin birleştirilmesi.
 *
 * SAF: I/O yok, React yok. Girdi iki dizi (bütçe planı satırları ve fiş
 * hareketleri), çıktı maliyet merkezi ağacı.
 *
 * ─── EŞLEŞTİRME ANAHTARI: maliyet merkezi × kategori × ay ────────────────
 * Şirket anahtara GİRMEZ ve bu bilinçlidir. Ölçüldü (2026-08-25): bütçe
 * planının 444 satırının 444'ü de `dtrk` şirketinde duruyor — plan grup
 * merkezinde, TEK bir tüzel kişilik altında tutuluyor. Gerçekleşen gider ise
 * kapsamdaki 25 şirketin herhangi birinde muhasebeleşebiliyor. Şirketi
 * anahtara koymak, DTRK dışındaki her gerçekleşen satırı "bütçesiz" gösterir
 * ve FARK'ı ikiye böler. Plan zaten MALİYET MERKEZİ × KATEGORİ düzeyinde
 * yapılıyor (entity'nin kolonları bunlar); karşılaştırma da o düzeyde olur.
 * Şirket bu ağaçta HİÇ GÖRÜNMEZ — merkez satırının altındaki şirket
 * altyazısı kaldırıldı; bilgi Gerçekleşen sekmesinin "Şirket Adı"
 * kolonunda durur.
 *
 * ─── FARKIN YÖNÜ ─────────────────────────────────────────────────────────
 * `variance = bütçe − gerçekleşen`. POZİTİF = bütçenin altında (iyi),
 * NEGATİF = bütçe aşımı (kötü). Ters çevirmek raporla ayrışır.
 *
 * ─── YÜZDE ───────────────────────────────────────────────────────────────
 * Her kademede TOPLAMLARDAN yeniden hesaplanır; alt yüzdelerin ortalaması
 * ALINMAZ. Bütçe 0 ise `null` döner ("—" basılır) — ∞ ya da %0 değil.
 */
import type { FixedCostRow } from "@/freight/lib/dataverse/fixedCosts";
import type { BudgetCostRow } from "@/freight/lib/dataverse/budgetCosts";
import { costCenterLabel } from "@/freight/data/costCenterLabels";
import { normKey } from "@/freight/lib/keyNorm";
import type { PlannedCostRow } from "@/freight/lib/dataverse/plannedCosts";

export interface PnlAmounts {
  /** Plandaki YILLIK bütçe — tekilleştirilmiş, Σ DEĞİL. */
  annualBudgetUsd: number;
  /** Seçili ayların aylık bütçelerinin toplamı. */
  periodBudgetUsd: number;
  actualUsd: number;
  /**
   * Bu merkez+kategori için PLANLANAN (Projected sekmesinin kaynağı),
   * seçili aylarda. Plan yoksa 0.
   */
  projectedUsd: number;
  /**
   * bütçe − planlanan − gerçekleşen. Pozitif = bütçenin altında.
   *
   * ⚠️ Plan da bütçeyi TÜKETİR (2026-09-03, istek üzerine): ay içinde
   * söz verilmiş ama henüz fişe dönmemiş harcama, kalan bütçeyi
   * bugünden azaltır. Yalnız `bütçe − gerçekleşen` bakmak, planı
   * onaylanmış bir merkezi "bütçenin altında" gösterirdi.
   */
  varianceUsd: number;
  /** Bütçe 0 ise null. */
  variancePct: number | null;
}

export interface PnlCategoryNode extends PnlAmounts {
  key: string;
  category: string;
  /** Bu merkez+kategorinin fiş hareketleri (tarihe göre yeni→eski). */
  rows: FixedCostRow[];
  /**
   * Aramaya uyan hareketler — yalnız kategori HAREKETİ yüzünden kaldıysa
   * dolu. Toplamlar `rows`tan kalır: eşleşmeyen fiş farkı yalan söyletmesin.
   */
  matchedRows?: FixedCostRow[];
  /** Plan satırları (tarihe göre eski→yeni) — öngörü detayı bunlardan. */
  planRows: PlannedCostRow[];
}

export interface PnlCenterNode extends PnlAmounts {
  key: string;
  costCenter: string;
  categories: PnlCategoryNode[];
  transactionCount: number;
  hasBudget: boolean;
  hasActual: boolean;
}

/**
 * ⚠️ **AŞIM HÜKMÜ TEK YERDE.** Bu predicate ÜÇ yerde birden okunur:
 * seçicinin `overspendCount`/`topOverspend` döngüsü, `FixedCostsPage`in
 * arama sonrası yeniden kurduğu özet ve UYARI kuralı
 * (`src/freight/lib/alerts/`). Uyarı kendi eşiğini yazsaydı bu, aynı
 * rakamı yazan YEDİNCİ yüzey olurdu (bkz. CLAUDE.md "ALTI yüzey aynı
 * kolon kümesini yazar") ve ilk ayrışmada kullanıcı hangisine güveneceğini
 * bilemezdi.
 *
 * ⚠️ **`periodBudgetUsd > 0` ŞARTI DENENDİ VE AYNI GÜN GERİ ALINDI**
 * (2026-09-10, sahada bildirildi). Gerekçesi "bütçesi olmayan merkez
 * bütçesini aşamaz" idi ve KULAĞA doğru geliyordu; ölçülen sonucu şuydu:
 * HQ - EXECUTIVE MANAGEMENT'ın eylül bütçesi girilmemiş, planlanan 3.334 +
 * gerçekleşen 28 var, tablo farkı **(3.362) KIRMIZI** basıyor — ama sayaç
 * saymıyor ve uyarı hiç çıkmıyordu. Yani ekranın kendi kırmızısı ile onu
 * sayan rakam ayrışıyordu; kullanıcının koyduğu sözleşme de tam tersiydi:
 * "ekranda gördüğü negatif farkı uyarıda da görmeli".
 *
 * Hüküm bu yüzden tablonun boyama kuralının BİREBİR aynısıdır. Bütçesi
 * olmayan bir merkezde harcama, daha az değil DAHA ÇOK haberdir: hiç
 * plan yokken para çıkıyor. Ayrımı kural değil, uyarının METNİ taşır
 * (bkz. `alerts.nobudget.*`) — orada "bütçesi $0, aşım $3.362" demek
 * anlamsız olurdu.
 */
export function isOverspent(c: PnlCenterNode): boolean {
  return c.varianceUsd < 0;
}

export interface PnlSummary {
  centers: PnlCenterNode[];
  totals: PnlAmounts;
  /** Farkı NEGATİF olan (bütçeyi aşan) merkez sayısı. */
  overspendCount: number;
  /** En çok aşan merkezin adı — KPI altyazısı. */
  topOverspend: string;
  transactionCount: number;
  /** Dönemde hiç bütçe satırı yok ama gerçekleşen var. */
  budgetMissing: boolean;
}

/**
 * Bu dönem bütçesi GERÇEK bir bütçe mi?
 *
 * ⚠️ **1 USD'NİN ALTI "BÜTÇE YOK" SAYILIR** (2026-09-25, sahada: HQ -
 * EXECUTION / OPERATION · Marketing · Eylül'de Fark % "−23.838.800%"
 * yazıyordu). Planlayanlar bütçesiz ayları 0 yerine **0,01** ile
 * dolduruyor — ölçüldü: bütçe tablosunda 34 satır, o merkezde Ağu/Eyl/Eki/
 * Oca/Nis. `=== 0` kontrolü 0,01'i gerçek bütçe sayıyordu ve −2.384'ü
 * 0,01'e bölüyordu. Yüzde, uyarının "bütçesiz" cümlesi ve sunumun grup
 * satırı bu TEK kuralı okur. Rakamın kendisi (0,01) DEĞİŞMEZ — fark yine
 * `bütçe − planlanan − gerçekleşen`.
 */
export function hasPeriodBudget(budget: number): boolean {
  return Math.abs(budget) >= 1;
}

/** Fark %: bütçe yoksa `null` ("—"), ∞ ya da uydurma yüzde değil. */
export function variancePctOf(budget: number, variance: number): number | null {
  if (!hasPeriodBudget(budget)) return null;
  return (variance / budget) * 100;
}

function pct(budget: number, variance: number): number | null {
  return variancePctOf(budget, variance);
}

function amounts(
  annual: number,
  budget: number,
  actual: number,
  projected: number,
): PnlAmounts {
  const varianceUsd = budget - projected - actual;
  return {
    annualBudgetUsd: annual,
    periodBudgetUsd: budget,
    actualUsd: actual,
    projectedUsd: projected,
    varianceUsd,
    variancePct: pct(budget, varianceUsd),
  };
}

/**
 * Yıllık bütçe TOPLANMAZ, TEKİLLEŞTİRİLİR.
 *
 * `annualBudgetUsd` planın her aylık satırında tekrar eder; Σ almak 12 katı
 * üretir. Anahtara MALİ DÖNEM de girer: Haziran–Temmuz'u kapsayan bir
 * aralıkta aynı merkezin iki mali yıl planı bulunabilir ve dönemsiz bir
 * anahtar birini yutar.
 */
export function sumAnnualBudget(rows: readonly BudgetCostRow[]): number {
  const seen = new Map<string, number>();
  for (const r of rows) {
    seen.set(`${r.costCenter}|${r.category}|${r.fiscalPeriod}`, r.annualBudgetUsd);
  }
  let total = 0;
  for (const v of seen.values()) total += v;
  return total;
}

/** Gerçekleşen satırın ay anahtarı — `invoiceDate` = DocumentDate ?? AccountingDate. */
function actualMonthKey(r: FixedCostRow): string {
  return (r.invoiceDate || "").slice(0, 7);
}

export function buildFixedCostsPnl(
  budgetRows: readonly BudgetCostRow[],
  actualRows: readonly FixedCostRow[],
  monthKeys: readonly string[],
  /**
   * BOŞ MERKEZLER — bu dönemde ne bütçesi ne harcaması olan kanonik
   * merkezler. Verilirse listeye sıfır satırı olarak eklenirler.
   *
   * ⚠️ LİSTEYİ ÇAĞIRAN SÜZER. Seçici erişim politikasını bilmez ve
   * bilmemeli; yetkisi olmayan bir merkezin adını sıfır satırı olarak
   * basmak, kullanıcıya varlığından haberi olmaması gereken bir merkezi
   * göstermek olurdu. Sayfa `canSeeCostCenter`ten geçmiş listeyi verir.
   *
   * Zaten satırı olan merkez ikinci kez EKLENMEZ.
   */
  emptyCenters?: readonly string[],
  /**
   * PLAN satırları (Projected sekmesinin kaynağı) — aynı pencere.
   * Verilmezse plan 0 sayılır ve fark eski davranışına döner.
   */
  plannedRows?: readonly PlannedCostRow[],
): PnlSummary {
  const months = new Set(monthKeys);

  interface Bucket {
    costCenter: string;
    category: string;
    budget: number;
    actual: number;
    projected: number;
    rows: FixedCostRow[];
    annualRows: BudgetCostRow[];
    /** Plan satırları — öngörü sayfasının detay kırılımı bunlardan. */
    planRows: PlannedCostRow[];
  }
  const buckets = new Map<string, Bucket>();
  const bucket = (costCenter: string, category: string): Bucket => {
    const key = `${costCenter}|${category}`;
    let b = buckets.get(key);
    if (!b) {
  b = { costCenter, category, budget: 0, actual: 0, projected: 0, rows: [], annualRows: [], planRows: [] };
      buckets.set(key, b);
    }
    return b;
  };

  /**
   * Merkez KİMLİĞİ kanonik addır — `costCenterLabel`.
   *
   * ERP'de adlar yenilendi ama eskiler defterde duruyor ve kapsam listesi
   * İKİSİNİ BİRDEN taşıyor (ölçüldü: 13 çift, ör. "IRAK" + "IRAQ -
   * OPERATIONS"). Yalnızca ekranda etiketleseydik ağaçta AYNI adla iki
   * satır çıkar, bütçesi birinde gerçekleşeni ötekinde kalır ve fark
   * ikiye bölünürdü. Aynı gerçek merkez, tek satır.
   *
   * Erişim süzgeci (`scopeRowsByCostCenter`) bu birleştirmeden ÖNCE ham ad
   * üzerinde çalışıyor, yani kapsamı olmayan satır buraya hiç gelmiyor.
   */
  const centerKey = (raw: string) => costCenterLabel(normKey(raw));

  let budgetLines = 0;
  for (const r of budgetRows) {
    // Pencere dışındaki ay sorguya girmemiş olmalı; yine de anahtar kümesi
    // kesin sınırdır (yuvarlama iki tarafta da aynı olsun).
    if (months.size > 0 && !months.has(r.monthKey)) continue;
    budgetLines++;
    const b = bucket(centerKey(r.costCenter), r.category);
    b.budget += r.monthlyBudgetUsd;
    b.annualRows.push(r);
  }

  for (const r of plannedRows ?? []) {
    if (months.size > 0 && !months.has(r.monthKey)) continue;
    const b = bucket(centerKey(r.costCenter), normKey(r.category));
    b.projected += r.monthlyBudgetUsd;
    b.planRows.push(r);
  }

  for (const r of actualRows) {
    const mk = actualMonthKey(r);
    if (months.size > 0 && mk && !months.has(mk)) continue;
    const costCenter = centerKey(r.costCenter);
    const category = normKey(r.category);
    const b = bucket(costCenter, category);
    b.actual += r.amountUsd;
    b.rows.push(r);
  }

  // Merkez düzeyine yukarı toplama.
  const centerMap = new Map<string, PnlCategoryNode[]>();
  const centerAnnualRows = new Map<string, BudgetCostRow[]>();
  for (const b of buckets.values()) {
    /* ÜÇÜ DE yoksa satır ÜRETİLMEZ.
     *
     * ⚠️ PLAN da bir varlık sebebidir. Koşul bir dönem yalnız bütçe ve
     * gerçekleşene bakıyordu (Planlanan kolonu eklenmeden önce yazılmıştı)
     * ve YALNIZCA planı olan bir merkez × kategori sessizce düşüyordu:
     * Planlanan sekmesinde rakam görünüyor, Bütçe vs Gerçekleşen'de hiç
     * satır yok. Sahada bildirildi (DJIBOUTI - INVESTMENT, Eylül) — o
     * merkezin yıllık bütçesi YOK (öngörü bölümünde ölçülmüştü) ve o ayda
     * gerçekleşeni de yoktu, geriye yalnız 14.000'lik plan kalıyordu.
     *
     * Fark `bütçe − planlanan − gerçekleşen` olduğu için bu satırın
     * düşmesi rakamı da bozuyordu: bütçesiz bir plan, farkı NEGATİF
     * yapmalı (taahhüt var, karşılığı yok), sıfır değil. */
    if (b.budget === 0 && b.actual === 0 && b.projected === 0 && b.rows.length === 0) continue;
    const annual = sumAnnualBudget(b.annualRows);
    const node: PnlCategoryNode = {
      key: `${b.costCenter}|${b.category}`,
      category: b.category,
      rows: b.rows.slice().sort((x, y) => y.invoiceDate.localeCompare(x.invoiceDate)),
      planRows: b.planRows.slice().sort((x, y) => (x.dateIso || "").localeCompare(y.dateIso || "")),
      ...amounts(annual, b.budget, b.actual, b.projected),
    };
    const list = centerMap.get(b.costCenter);
    if (list) list.push(node);
    else centerMap.set(b.costCenter, [node]);
    const ar = centerAnnualRows.get(b.costCenter);
    if (ar) ar.push(...b.annualRows);
    else centerAnnualRows.set(b.costCenter, [...b.annualRows]);
  }

  const centers: PnlCenterNode[] = [];
  for (const [costCenter, categories] of centerMap) {
    let budget = 0;
    let actual = 0;
    let projected = 0;
    let txCount = 0;
    for (const c of categories) {
      budget += c.periodBudgetUsd;
      actual += c.actualUsd;
      projected += c.projectedUsd;
      txCount += c.rows.length;
    }
    const annual = sumAnnualBudget(centerAnnualRows.get(costCenter) ?? []);
    // Kategoriler de tutara göre: merkezin içinde de en büyük kalem üstte.
    categories.sort(
      (a, b) =>
        b.periodBudgetUsd - a.periodBudgetUsd ||
        b.actualUsd - a.actualUsd ||
        a.category.localeCompare(b.category, "tr"),
    );
    centers.push({
      key: costCenter,
      costCenter,
      categories,
      transactionCount: txCount,
      hasBudget: hasPeriodBudget(budget),
      hasActual: actual !== 0 || txCount > 0,
      ...amounts(annual, budget, actual, projected),
    });
  }

  /* Boş merkezler — hepsi sıfır, kategorisi yok. Sıralamanın sonunda
     kalırlar (bütçe 0, gerçekleşen 0), yani dolu satırların önüne
     geçmezler. `hasBudget`/`hasActual` false: para kolonları "—" basar,
     tıpkı bütçesi olmayan bir merkezin bugünkü davranışı gibi. */
  if (emptyCenters?.length) {
    const seen = new Set(centers.map((c) => c.costCenter));
    for (const name of emptyCenters) {
      if (seen.has(name)) continue;
      seen.add(name);
      centers.push({
        key: name,
        costCenter: name,
        categories: [],
        transactionCount: 0,
        hasBudget: false,
        hasActual: false,
        ...amounts(0, 0, 0, 0),
      });
    }
  }

  // Varsayılan sıra: DÖNEM BÜTÇESİ AZALAN — en büyük bütçeli merkez en
  // üstte. Bir dönem fark-artan (en büyük aşım üstte) sıralanıyordu; pratikte
  // okuyan önce "parayı nereye ayırdık" diye bakıyor ve küçük bir merkezin
  // yüzde olarak büyük aşımı listenin başını işgal ediyordu. Bütçesi olmayan
  // ama harcaması olan merkezler bütçe 0 olduğu için dibe düşmesin diye
  // ikinci anahtar GERÇEKLEŞEN.
  centers.sort(
    (a, b) =>
      b.periodBudgetUsd - a.periodBudgetUsd ||
      b.actualUsd - a.actualUsd ||
      a.costCenter.localeCompare(b.costCenter, "tr"),
  );

  let tBudget = 0;
  let tActual = 0;
  let tx = 0;
  let overspendCount = 0;
  let topOverspend = "";
  let worst = 0;
  for (const c of centers) {
    tBudget += c.periodBudgetUsd;
    tActual += c.actualUsd;
    tx += c.transactionCount;
    if (isOverspent(c)) {
      overspendCount++;
      if (c.varianceUsd < worst) {
        worst = c.varianceUsd;
        topOverspend = c.costCenter;
      }
    }
  }
  const tAnnual = sumAnnualBudget(budgetRows);
  const tProjected = centers.reduce((n, c) => n + c.projectedUsd, 0);

  return {
    centers,
    totals: amounts(tAnnual, tBudget, tActual, tProjected),
    overspendCount,
    topOverspend,
    transactionCount: tx,
    budgetMissing: budgetLines === 0 && tx > 0,
  };
}

/** Pencerenin ay anahtarları — "2026-07" … "2026-09". */
export function monthKeysBetween(from: string, to: string): string[] {
  const a = new Date(`${from}T00:00:00`);
  const b = new Date(`${to}T00:00:00`);
  const out: string[] = [];
  let cur = new Date(a.getFullYear(), a.getMonth(), 1);
  const end = new Date(b.getFullYear(), b.getMonth(), 1);
  while (cur <= end) {
    out.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}`);
    cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
  }
  return out;
}
