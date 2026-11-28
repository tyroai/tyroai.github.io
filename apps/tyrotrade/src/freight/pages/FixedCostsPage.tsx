import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { rangeFromPeriodParam } from "@/freight/lib/fixedCostsPeriod";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import NumberFlow from "@number-flow/react";
import { HugeiconsIcon } from "@hugeicons/react";
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon";
import Building02Icon from "@hugeicons/core-free-icons/Building02Icon";
import DollarCircleIcon from "@hugeicons/core-free-icons/DollarCircleIcon";
import Invoice02Icon from "@hugeicons/core-free-icons/Invoice02Icon";
import ReceiptTextIcon from "@hugeicons/core-free-icons/ReceiptTextIcon";
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon";
import SquareLock02Icon from "@hugeicons/core-free-icons/SquareLock02Icon";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { ExcelExportButton } from "@/freight/components/data-management/ExcelExportButton";
import {
  buildPresentationHtml,
  downloadPresentation,
  presentationFileName,
} from "@/freight/lib/export/presentationExport";
import { guardBrand } from "@/freight/lib/export/brandInk";
import { readLightBrand } from "@/freight/lib/export/readBrand";
import { buildPptx } from "@/freight/lib/export/pptxExport";
import { PresentationMenu } from "@/freight/components/fixed-costs/PresentationMenu";
import { EfcHeader, EfcLedgerTop, EfcPnl, EfcTools } from "@/nonagro/fixed-costs/EnergyFixedCosts";
import { EfcLoadingCard, EfcSkeleton } from "@/nonagro/fixed-costs/Loading";
import { EfcActualTop, EfcBudgetTop } from "@/nonagro/fixed-costs/TabTop";
import { EfcTabLedger } from "@/nonagro/fixed-costs/TabLedger";
import { useEfcView } from "@/nonagro/fixed-costs/view";
import { RichTooltip } from "@/freight/components/common/RichTooltip";
import { StatTile } from "@/freight/components/fixed-costs/StatTile";
import { KpiBar } from "@/freight/components/fixed-costs/KpiBar";
import { KpiGrid } from "@/freight/components/fixed-costs/KpiGrid";
import { FixedCostsTabs, type FcTab } from "@/freight/components/fixed-costs/FixedCostsTabs";
import { BudgetTab, type BudgetStats } from "@/freight/components/fixed-costs/BudgetTab";
import { PnlTab } from "@/freight/components/fixed-costs/PnlTab";
import {
  BUDGET_COLUMNS,
  budgetCellText,
  PLANNED_COLUMNS,
  type BudgetField,
} from "@/freight/components/fixed-costs/budgetColumns";
import { groupBudgetRows } from "@/freight/lib/selectors/budgetGroups";
import { useBudgetCosts } from "@/freight/hooks/useBudgetCosts";
import { usePlannedCosts } from "@/freight/hooks/usePlannedCosts";
import { sumAnnualBudget, buildFixedCostsPnl, monthKeysBetween, isOverspent, hasPeriodBudget, variancePctOf, type PnlSummary } from "@/freight/lib/selectors/fixedCostsPnl";
import type { BudgetCostRow } from "@/freight/lib/dataverse/budgetCosts";
import type { PlannedCostRow } from "@/freight/lib/dataverse/plannedCosts";
import type { ExcelSheetSpec } from "@/freight/lib/export/excelExport";
import {
  FixedCostsTable,
  sortFixedCostRows,
  cellText,
  type FixedCostSort,
} from "@/freight/components/fixed-costs/FixedCostsTable";
import {
  applyColumnOrder,
  clearColumnOrder,
  isDefaultOrder,
  readColumnOrder,
  readKpiVisible,
  writeColumnOrder,
  writeKpiVisible,
  DEFAULT_COLUMNS,
  foldTr,
  type FixedCostField,
} from "@/freight/components/fixed-costs/columns";
import { ChevronDown, ChevronUp } from "@/freight/icons";
import {
  applyGroupedOrder,
  clearGroupedOrder,
  isDefaultGroupedOrder,
  readGroupedOrder,
  writeGroupedOrder,
} from "@/freight/components/fixed-costs/groupedColumns";
import { PNL_DEFAULT_COLUMNS } from "@/freight/components/fixed-costs/PnlGroupTable";
import {
  BUDGET_TREE_COLUMNS,
  PLANNED_TREE_COLUMNS,
} from "@/freight/components/fixed-costs/BudgetGroupTable";
import { DateRangePicker } from "@/freight/components/fixed-costs/DateRangePicker";
import {
  ScopedSearch,
  SCOPE_ALL,
  type SearchScope,
} from "@/freight/components/fixed-costs/ScopedSearch";
import {
  LoadingStage,
  STAGE_EXIT_HOLD_MS,
  STAGE_MIN_VISIBLE_MS,
} from "@/freight/components/fixed-costs/LoadingStage";
import { useFixedCosts } from "@/freight/hooks/useFixedCosts";
import type { DateBasis } from "@/freight/lib/dataverse/fixedCosts";
import {
  currentMonthRange,
  clampRange,
  futureMaxIso,
  toIsoDate,
  REPORT_COMPANIES,
  REPORT_COST_CENTER_LIST,
  type FixedCostRow,
} from "@/freight/lib/dataverse/fixedCosts";
import { EXPENSE_CATEGORIES } from "@/freight/data/expenseAccounts";
import { categoryLabel } from "@/freight/data/expenseCategoryLabels";
import { costCenterLabel } from "@/freight/data/costCenterLabels";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import {
  TONE_EXPENSE,
  TONE_SEA,
  TONE_CARGO,
  TONE_VELOCITY,
} from "@/freight/components/details/AccentIconBadge";
import { AnimatedNumber } from "@/freight/components/dashboard/AnimatedNumber";
import { formatNumber } from "@/freight/lib/format";
import { getNumberLocale } from "@/lib/numberLocale";
import { cn } from "@/lib/utils";
import { useLocale } from "@/hooks/useLocale";
import { useRefreshFeedback } from "@/freight/hooks/useRefreshFeedback";
import { useSectionAccess } from "@/nonagro/useSectionAccess";
import { fetchPlannedCosts } from "@/freight/lib/dataverse/plannedCosts";
import { fetchBudgetCosts, budgetMonthWindow } from "@/freight/lib/dataverse/budgetCosts";
import { startRefreshToast } from "@/lib/refreshToast";
import { fetchFixedCosts } from "@/freight/lib/dataverse/v2/fixedCostLines";
import { scopeRowsByCostCenter } from "@/access";
import { rowsOfSection } from "@/freight/lib/dataverse/costCenters";

/**
 * Sabit Giderler — Power BI "FİŞ HAREKETLERİ" raporunun uygulama içi hâli.
 *
 * Üstte tarih filtresi + serbest metin araması vardır; şirket / hesap /
 * maliyet merkezi / fiş süzgeçleri bilinçli olarak yoktur. Rapor sabit bir
 * kapsam üzerinde çalışır (25 şirket, 4 gider kategorisi, tanımlı maliyet
 * merkezleri) — kapsam kullanıcıya bırakılsaydı aynı soru iki kişide iki
 * farklı toplam verirdi. Kapsam `lib/dataverse/fixedCosts.ts` içinde, MCP
 * ayarlarıyla aynı listelerde tanımlıdır.
 *
 * Arama TÜM kolonların görünen metninde arar ve altındaki HER ŞEYİ diler:
 * KPI kartları, tablo, tfoot toplamı ve Excel çıktısı hep aynı dilimi okur —
 * ekrandaki hiçbir sayı bir diğeriyle çelişemez.
 *
 * Vurgu bütçesi: filtre satırında aktif dönem hapı, tabloda aktif
 * sıralamanın 2px alt çizgisi, yükleme sahnesinde halkanın yayı — her biri
 * TEK vurgu taşır, sayılar mürekkep rengindedir. KPI satırı bilinçli
 * istisnadır: uygulamanın geri kalanının zaten kullandığı
 * `AccentIconBadge` dilinde (bkz. `details/ExpectedRealizedExpenseCard`
 * ve kardeşleri) dört ayrı anlamsal tonla basılır — dört rakam art arda
 * durunca aynı vurgusuzlukta tek bir blok gibi okunuyordu; rozet renkleri
 * onları anında ayırt edilir kılar ve sayının kendisi yine mürekkeptir,
 * boyanan rozettir.
 *
 * Varsayılan dönem: içinde bulunulan ayın 1'i → bugün.
 */

const ALL_FIELDS: readonly FixedCostField[] = DEFAULT_COLUMNS.map((c) => c.field);

/** P&L'de aramanın kapsayabileceği alanlar. Fiş ve hareket metni BİLEREK
 *  yok: eşleşmeyen bir hareket gerçekleşen toplamdan düşer ve FARK sessizce
 *  yanlış çıkar. */
const PNL_ORDER_KEY = "tyrotrade-fixedcosts-pnl-columns-v1";
const BUDGET_ORDER_KEY = "tyrotrade-fixedcosts-budget-columns-v1";
/* Planlanan, Bütçe ile AYNI kolonları kullanıyor ama sırası AYRI
   hatırlanır: iki ayrı sekme, iki ayrı okuma alışkanlığı. */
const PLANNED_ORDER_KEY = "tyrotrade-fixedcosts-planned-columns-v1";

const PNL_SCOPE_COLUMNS: readonly { field: string; labelKey: string }[] = [
  { field: "companyName", labelKey: "fc.budget.col.company" },
  { field: "costCenter", labelKey: "fc.budget.col.costCenter" },
  { field: "category", labelKey: "fc.budget.col.category" },
  { field: "voucher", labelKey: "fc.col.voucher" },
  { field: "accountName", labelKey: "fc.col.accountName" },
  { field: "party", labelKey: "fc.col.party" },
  { field: "description", labelKey: "fc.col.description" },
];

/**
 * Arama sorgusu = VEYA ile bağlı GRUPLAR, her grup VE ile bağlı kelimeler
 * (2026-10-07, istek üzerine: *"legal yazdı, bir de hukuk — ikisini OR'lu
 * aratsın; veri girişçi bazen hukuk yazmış oluyor"*). Ayraç `|`; kutudaki
 * "+" düğmesi onu ekler. `legal | hukuk avukat` = legal VEYA (hukuk VE avukat).
 */
type QueryGroups = readonly (readonly string[])[];

function matchGroups(haystack: string, groups: QueryGroups): boolean {
  return groups.some((g) => g.every((tk) => haystack.includes(tk)));
}

/** Bütçe vs Gerçekleşen'de aranan HAREKET alanları (kuyunun kolonları). */
const TX_SEARCH_FIELDS = ["companyName", "voucher", "accountName", "party", "description"] as const;

/**
 * P&L özeti — Bütçe vs Gerçekleşen tablosunun ve SUNUMUN tek kaynağı.
 *
 * ⚠️ Bileşenin DIŞINDA duruyor, çünkü iki yerden çağrılıyor: ekrandaki
 * memo ve sunum indirmesi. Sunum hangi sekmeden indirilirse indirilsin
 * AYNI çıktıyı üretmek zorunda (istek üzerine, 2026-09-03); Gerçekleşen
 * ya da Planlanan sekmesindeyken P&L verisi ekranda ÇEKİLMİYOR, o yüzden
 * indirme anında çekilip bu fonksiyona veriliyor. İki kopya yazılsaydı
 * biri güncellenmediğinde sunum ekrandan sessizce ayrışırdı.
 */
function composePnlSummary(args: {
  budgetRows: readonly BudgetCostRow[];
  actualRows: readonly FixedCostRow[];
  plannedRows: readonly PlannedCostRow[];
  from: string;
  to: string;
  emptyCenters: readonly string[] | undefined;
  tokens: QueryGroups;
  scope: SearchScope;
  /**
   * Yalnız bütçesini AŞAN merkezler (2026-09-21, istek üzerine).
   *
   * Bildirimlerdeki ve uyarı postasındaki "Sabit Giderler'de aç" düğmesi
   * `?over=1` ile geliyor: okuyan oraya "hangi merkezler aştı" sorusuyla
   * gidiyor ve 20 merkezlik bir ağaçta kırmızı satırları elle araması
   * gerekiyordu.
   *
   * ⚠️ **HÜKÜM SEÇİCİDEN GELİR** (`isOverspent`) — aşağıdaki sayaç ve
   * tablonun kırmızı boyaması da onu okuyor. Burada ikinci bir "aşım"
   * tanımı yazmak, aynı ekranda iki farklı kırmızı demekti.
   *
   * ⚠️ **ALT SINIR YOK.** Uyarı motoru 1.000 USD altını elemeye devam
   * ediyor (`ALERTS.minAbsUsd`), bu süzgeç ELEMİYOR: sayfa kendi
   * sayacıyla tutarlı kalmak zorunda ve CLAUDE.md o ayrışmayı zaten
   * meşru sayıyor. Yani bağlantıdan gelen liste uyarıdakinden UZUN
   * olabilir; Bildirimler sayfasının dipnotu bunu yazıyor.
   */
  overspentOnly: boolean;
}): PnlSummary {
  const { budgetRows, actualRows, plannedRows, from, to, emptyCenters, tokens, scope, overspentOnly } = args;

    const months = monthKeysBetween(from, to);
    const summary = buildFixedCostsPnl(budgetRows, actualRows, months, emptyCenters, plannedRows);
    if (tokens.length === 0 && !overspentOnly) return summary;

    /**
     * ⚠️ SÜZGEÇ KATEGORİ KADEMESİNE DE İNER — ve inmediği için "bu değere
     * göre filtrele" bu sekmede ÇALIŞMIYOR görünüyordu (bildirilen hata).
     *
     * Eski hâli yalnızca MERKEZLERİ süzüyordu ve samanlık merkezin adı +
     * BÜTÜN kategori adlarıydı. "Travel" yazınca Travel'ı olan her merkez
     * kalıyor ama içinde dört kategori de duruyordu: ekranda hiçbir şey
     * değişmiyor. Üstelik `scope` (sağ tık menüsünün ayarladığı kolon) bu
     * dilimde hiç okunmuyordu.
     *
     * Yeni kural:
     *   • Merkez ADI eşleşiyorsa merkez BÜTÜN kategorileriyle kalır
     *     (kullanıcı merkezi arıyor, kalemlerini değil).
     *   • Eşleşmiyorsa yalnız EŞLEŞEN KATEGORİLER kalır ve merkezin
     *     toplamları onlardan yeniden hesaplanır.
     *   • `scope` hangi tarafa bakılacağını kısar.
     *
     * ⚠️ Toplamları daraltmak burada GÜVENLİ, hareket metninde değildi:
     * kategoriye göre daralınca bütçe ve gerçekleşen BİRLİKTE daralıyor,
     * yani fark anlamlı kalıyor. Eşleşmeyen bir FİŞ ise yalnız
     * gerçekleşeni düşürür ve farkı sessizce yalan söyletirdi — bu yüzden
     * fiş/hareket metni samanlığa hâlâ GİRMİYOR.
     */
    const byCenter = scope === SCOPE_ALL || scope === "costCenter";
    const byCategory = scope === SCOPE_ALL || scope === "category";
    /* HAREKET ARAMASI (2026-10-07, istek üzerine): fiş · hesap · cari ·
       metin · şirket. Eşleşen hareketin KATEGORİSİ TÜM toplamlarıyla
       kalır, kuyu yalnız eşleşenleri gösterir — fark yalan söylemez. */
    const txFields = TX_SEARCH_FIELDS.filter((f) => scope === SCOPE_ALL || scope === f);
    const txHit = (r: FixedCostRow) => {
      const h = foldTr(txFields.map((f) => String(r[f] ?? "")).join("\n"));
      return matchGroups(h, tokens);
    };
    let keep: typeof summary.centers = [];
    // Arama yokken tüm merkezler geçer; aşım süzgeci AŞAĞIDA, ayrı bir
    // adım olarak uygulanır — ikisi bağımsız ve birlikte daraltır.
    if (tokens.length === 0) keep = summary.centers.slice();
    else
    for (const c of summary.centers) {
      const centerHit =
        byCenter && matchGroups(foldTr(c.costCenter), tokens);
      if (centerHit) {
        keep.push(c);
        continue;
      }
      const cats: typeof c.categories = [];
      for (const x of c.categories) {
        // Kategori EKRAN ADIYLA aranır: kullanıcı ne görüyorsa onu yazar.
        // Ham ERP yazımı (yazım hatalı, kesik) hiçbir yerde görünmüyor.
        if (byCategory && matchGroups(foldTr(categoryLabel(x.category)), tokens)) {
          cats.push(x);
          continue;
        }
        if (txFields.length === 0) continue;
        const hits = x.rows.filter(txHit);
        if (hits.length) cats.push({ ...x, matchedRows: hits });
      }
      if (cats.length === 0) continue;
      let b = 0;
      let a = 0;
      let pj = 0;
      let tx = 0;
      let annual = 0;
      for (const x of cats) {
        b += x.periodBudgetUsd;
        a += x.actualUsd;
        pj += x.projectedUsd;
        tx += x.rows.length;
        annual += x.annualBudgetUsd;
      }
      const v = b - pj - a;
      keep.push({
        ...c,
        categories: cats,
        transactionCount: tx,
        hasBudget: hasPeriodBudget(b),
        hasActual: a !== 0 || tx > 0,
        annualBudgetUsd: annual,
        periodBudgetUsd: b,
        actualUsd: a,
        projectedUsd: pj,
        varianceUsd: v,
        variancePct: variancePctOf(b, v),
      });
    }
    /* ⚠️ AŞIM SÜZGECİ ARAMADAN SONRA. Arama kategori kademesine inip
       merkezin toplamlarını YENİDEN hesaplıyor; aşım hükmü o yeniden
       hesaplanmış farka bakmak zorunda, yoksa "Travel" araması sonrası
       ekranda farkı artı olan bir merkez "aşan" diye kalırdı. */
    if (overspentOnly) keep = keep.filter((c) => isOverspent(c));

    // Toplamlar GÖRÜNEN alt kümeye göre yeniden hesaplanır — gerçekleşen
    // sekmesindeki `fc.stat.total.note` davranışının aynısı.
    let budgetSum = 0;
    let actualSum = 0;
    let projectedSum = 0;
    let tx = 0;
    let overspend = 0;
    let worst = 0;
    let topOverspend = "";
    for (const c of keep) {
      budgetSum += c.periodBudgetUsd;
      actualSum += c.actualUsd;
      projectedSum += c.projectedUsd;
      tx += c.transactionCount;
      // ⚠️ Hüküm SEÇİCİDEN gelir, burada tekrar YAZILMAZ: bu blok arama
      // süzgecinden sonra özeti yeniden kuruyor ve iki yerde iki farklı
      // "aşım" tanımı, aynı ekranda iki farklı sayaç demekti.
      if (isOverspent(c)) {
        overspend++;
        if (c.varianceUsd < worst) {
          worst = c.varianceUsd;
          topOverspend = c.costCenter;
        }
      }
    }
    const variance = budgetSum - projectedSum - actualSum;
    return {
      ...summary,
      centers: keep,
      totals: {
        annualBudgetUsd: summary.totals.annualBudgetUsd,
        periodBudgetUsd: budgetSum,
        actualUsd: actualSum,
        projectedUsd: projectedSum,
        varianceUsd: variance,
        variancePct: variancePctOf(budgetSum, variance),
      },
      overspendCount: overspend,
      topOverspend,
      transactionCount: tx,
    };
  }

export function FixedCostsPage() {
  const { t, locale } = useLocale();
  const reduceMotion = useReducedMotion();
  const pageAccent = useBrandAccent();

  /* ── BAĞLANTIDAN GELEN SÜZGEÇ (2026-09-21, istek üzerine) ────────────
     Bildirimler ve uyarı postası "Sabit Giderler'de aç" düğmesini
     `?over=1&period=YYYY-AA` ile kuruyor.

     ⚠️ **`period` DE TAŞINMAK ZORUNDA.** Uyarı ayın ilk 7 gününde GEÇEN
     ayı anlatıyor (`alertMonthRange`), sayfa ise İÇİNDE BULUNULAN ayla
     açılıyor — CLAUDE.md bu ayrışmayı zaten yazıyor. Yalnız `over`
     taşınsaydı o günlerde bağlantı başka bir ayın aşımlarını süzer ve
     özellik bozuk görünürdü.

     ⚠️ **Sekme URL'ye YAZILMAZ** ve bu kural kırılmadı: sayfa zaten
     "pnl" ile açılıyor, yani aşım süzgecinin ait olduğu sekme varsayılan.

     ⚠️ Parametreler BİR KEZ okunur (mount'ta); sonrasında durum
     kullanıcınındır. Adres çubuğunda kalmaları bilinçli — bağlantı
     paylaşılabilir olmalı; temizleme düğmesi `over`ı adresten de siler. */
  const [searchParams, setSearchParams] = useSearchParams();
  const linkPeriod = searchParams.get("period");
  const [range, setRange] = React.useState(() => rangeFromPeriodParam(linkPeriod));

  /** Yalnız bütçesini aşan merkezler — bkz. `composePnlSummary`. */
  const [overspentOnly, setOverspentOnly] = React.useState(() => searchParams.get("over") === "1");

  /** Süzgeci kapat VE adresten düş: yenileyince geri gelmemeli. */
  const clearOverspentOnly = React.useCallback(() => {
    setOverspentOnly(false);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("over");
        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  /* ── Tarih süzgecinin temeli (yalnız Gerçekleşen) ─────────────────────
     Varsayılan FATURA TARİHİ: raporun ve Power BI'ın kuralı bu, sayfa
     başka bir cevapla açılmamalı. "Oluşturulma" isteyen değiştirir.
     Kalıcı DEĞİL — tarih aralığı gibi bir SEÇİMdir, tercih değil; bir
     sonraki açılışta rapor yine PBI ile aynı rakamı verir.
     P&L sekmesi bundan ETKİLENMEZ: bütçe ayları fatura tarihine göre
     eşleşiyor, orada temeli değiştirmek bütçeyle gerçekleşeni farklı
     aylardan kıyaslardı. */
  const [dateBasis, setDateBasis] = React.useState<DateBasis>("invoice");

  /**
   * Üç görünüm tek sayfada: Gerçekleşen · Bütçe · P&L. Sekme bir KONUMdur —
   * localStorage'a ya da URL'ye yazılmaz (kolon sırası bir tercihtir, o
   * yazılır; bu değil).
   */
  const [tab, setTab] = React.useState<FcTab>("pnl");

  const {
    rows: allRows,
    scannedVouchers,
    fetchedAt,
    isLoading,
    isRefetching,
    progressInfo,
    error,
    refresh,
  } = useFixedCosts(range.from, range.to, { enabled: tab === "actual", dateBasis });

  // Bütçe: Bütçe ve P&L sekmelerinde çekilir. Pencere AYA yuvarlanır
  // (bütçe ay bazında planlanıyor) ve yuvarlanmış hâli kullanıcıya yazılır.
  const budget = useBudgetCosts(range.from, range.to, {
    enabled: tab === "budget" || tab === "pnl",
  });
  const budgetWindow = budget.window;

  /* Planlanan: YALNIZ kendi sekmesinde çekilir. Bütçenin kardeşi ama ayrı
     bir entity (`TRYAIFixedCostProjectEntity`) ve ayrı bir önbellek; P&L
     bu satırları KULLANMAZ — karşılaştırmanın bütçe tarafı bütçedir. */
  /* Plan iki sekmede birden gerekiyor: Planlanan'ın kendi tablosu ve
     Bütçe vs Gerçekleşen'in PLANLANAN kolonu (fark = bütçe − plan −
     gerçekleşen). Aynı pencere, aynı önbellek girdisi — ikinci bir
     sorgu değil. */
  const planned = usePlannedCosts(range.from, range.to, {
    enabled: tab === "planned" || tab === "pnl",
  });
  const plannedWindow = planned.window;

  /* ── Öngörü tablosu: mali yıl başı → ÖNCEKİ ay sonu gerçekleşen ──────
     Sunumdaki "Remaining Budget as of <önceki ay sonu>" kolonu bunu
     ister ve seçili pencereden BAŞKA bir aralıktır (bkz.
     sonraki ayın penceresi; özet `composePnlSummary` ile kurulur).

     ⚠️ Yalnız Planlanan sekmesindeyken çekilir: mali yılın tamamı ay ay
     taranıyor ve bu, öteki sekmelerde karşılığı olmayan bir maliyet. */
  /* ⚠️ ÖNGÖRÜ BİR SONRAKİ AYINDIR (2026-09-03, istek üzerine).
     Kullanıcının verdiği örnek sunum Ağustos raporudur ama son sayfası
     "FORECASTED - FIXED COST SEPT '26" der: rapor biten ayı anlatır,
     öngörü gelecek ayı. Bir tur SEÇİLİ ayın planı gösterildi ve bu,
     Ağustos raporunda Ağustos planını okutuyordu — geçmişi "öngörü" diye
     sunmak.

     İki aralık:
       actualTo  = mali yıl başı → SEÇİLİ ayın SONU   (kalan bütçe buradan)
       planFrom  = SONRAKİ ay                          (öngörülen harcama) */
  const forecastRange = React.useMemo(() => {
    const first = plannedWindow.lastMonthStart; // "YYYY-MM-01" — pencerenin SON ayı
    const y = Number(first.slice(0, 4));
    const m = Number(first.slice(5, 7));
    const fyStartYear = m >= 7 ? y : y - 1;
    const pad = (n: number) => String(n).padStart(2, "0");
    // Seçili ayın son günü.
    const end = new Date(y, m, 0);
    // Sonraki ayın ilk ve son günü.
    const nextStart = new Date(y, m, 1);
    const nextEnd = new Date(y, m + 1, 0);
    const iso = (d: Date) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    return {
      from: `${fyStartYear}-07-01`,
      to: iso(end),
      planFrom: iso(nextStart),
      planTo: iso(nextEnd),
    };
  }, [plannedWindow.lastMonthStart]);


  // P&L'in GERÇEKLEŞEN'i de aynı yuvarlanmış pencereden gelir: yarım ayın
  // gerçekleşenini tam ayın bütçesiyle kıyaslamak her merkezi "bütçenin
  // altında" gösterirdi. Kullanıcının seçtiği aralık zaten tam aysa bu,
  // yukarıdaki çağrıyla AYNI önbellek anahtarıdır — ikinci bir tarama yok.
  const pnlActual = useFixedCosts(budgetWindow.from, budgetWindow.to, {
    enabled: tab === "pnl",
  });

  /* ── MALİYET MERKEZİ SATIR KAPSAMI ──────────────────────────────────────
     Kısıt bu sayfaya AİTTİR (diğer sayfalarda maliyet merkezi kavramı yok)
     ve üç sekmenin ÜÇÜNE birlikte uygulanır. Süzgeç, hooklardan çıkan üç
     dizinin tam üstünde duruyor — sayfanın altındaki her şey (KPI kartları,
     tablo, tfoot toplamı, gruplu ağaçlar, P&L farkı, Excel çıktısı, arama
     samanlığı) yalnızca bu üç diziyi okuduğu için kapsam tek yerde geçerli
     olur. Aşağıya tek bir süzülmemiş dizi sızsa kullanıcı bir sekmede
     göremediği tutarı diğerinde toplamda görürdü.

     Tam yetkilide (`"all"`) diziler AYNI REFERANSLA döner: yeni dizi
     üretmek, altındaki onlarca useMemo'yu her render'da geçersiz kılardı ve
     bu sayfa on binlerce satır taşıyabiliyor.

     Sayfaya hiç yetkisi olmayan bir kullanıcı buraya gelmez (rota
     korumalı), ama gelse boş kapsam boş tablo verir — fail-closed. */
  const access = useSectionAccess();
  const energy = access.section === "energy";
  // `energy` veri kapsamını, `efc` yeni tasarımı söyler (Trade'de profil seçimi).
  const [efc, efcView, setEfcView] = useEfcView(energy);
  /* Bölüm satırla ayrılır (`sectionOf`): tyroEnergy'de Energy şirketinin (TUSA) her merkezi ve öteki
     şirketlerin Energy merkezleri; Trade'de geri kalanı, kişinin merkez kapsamıyla. */
  const inSection = React.useCallback(
    <T extends { companyCode: string; costCenter: string }>(rs: readonly T[]): T[] =>
      rowsOfSection(energy ? rs : scopeRowsByCostCenter(rs, access), energy ? "energy" : "trade"),
    [access, energy],
  );
  const rows = React.useMemo(() => inSection(allRows), [allRows, inSection]);
  const budgetRows = React.useMemo(() => inSection(budget.rows), [budget.rows, inSection]);
  const plannedRows = React.useMemo(() => inSection(planned.rows), [planned.rows, inSection]);
  const pnlActualRows = React.useMemo(() => inSection(pnlActual.rows), [pnlActual.rows, inSection]);
  // tyroEnergy'nin merkez evreni: Energy merkezleri + Energy şirketinin satırlarında geçen merkezler.
  const centerScope = React.useMemo(
    () =>
      energy
        ? new Set([
            ...access.costCenters,
            ...[rows, budgetRows, plannedRows, pnlActualRows].flatMap((rs) => rs.map((r) => r.costCenter)),
          ])
        : access.costCenters,
    [energy, access.costCenters, rows, budgetRows, plannedRows, pnlActualRows],
  );

  /* Kapsamlı kullanıcıda "kaç merkezden kaçı" oranının BÖLENİ de daralır.
     `REPORT_COST_CENTERS.size` (36) sabit kalsaydı tek merkeze yetkili biri
     "1 / 36" okur ve raporun kendisini eksik sanardı. */
  // ⚠️ PAYDA da KANONİK olmalı. `REPORT_COST_CENTERS` eski ve yeni adı AYRI
  // sayıyor (36 ad, 13'ü çift); pay ise artık tekilleştirilmiş kanonik
  // merkez sayısı. İkisi ayrışınca oran sistematik olarak küçük çıkardı —
  // paydası yanlış bir çubuk yalandır (bkz. `StatTile.meter` kuralı).
  const centerTotal = React.useMemo(
    () =>
      centerScope === "all"
        ? new Set(REPORT_COST_CENTER_LIST.map((c) => costCenterLabel(c))).size
        : new Set([...centerScope].map((c) => costCenterLabel(c))).size,
    [centerScope],
  );
  // Şerit tablolarla AYNI adı yazmalı: politika ham adla yazılı ama tablo
  // kanonik adı gösteriyor; ikisi ayrışsaydı kullanıcı yetkili olduğu
  // merkezi tabloda başka bir adla görüp "bu bende yok" sanırdı. Eski ve
  // yeni adın ikisine birden yetkili olan tek ad okur (Set tekilleştirir).
  const scopedCenters =
    centerScope === "all" || access.tradeWide
      ? null
      : [...new Set([...centerScope].map((c) => costCenterLabel(c)))].sort();
  /**
   * BOŞ MERKEZLERİ GÖSTER — yalnız Bütçe vs Gerçekleşen sekmesi.
   *
   * Kapsamda 22 kanonik merkez var ama tipik bir dönemde 6-11'i satır
   * üretiyor. Ekranda hiç görünmeyen bir merkez "harcama olmadı" ile
   * "veri gelmedi"yi ayırt ettirmiyordu; açıldığında hepsi sıfır satırı
   * olarak listelenir.
   *
   * KALICI DEĞİL: tarih aralığı gibi bir GÖRÜNÜM tercihi ve varsayılanı
   * kapalı — sunumda 11 satır boş "—" listeyi seyreltirdi. Toplamlara
   * dokunmaz (0 + 0), yani "kapsam sabittir" kuralı da kırılmıyor.
   */
  const [showEmptyCenters, setShowEmptyCenters] = React.useState(false);
  /** Kullanıcının GÖREBİLDİĞİ kanonik merkezlerin tamamı. Yetki süzgeci
   *  burada uygulanır; seçici erişim politikasını bilmez.
   *
   *  Bir zamanlar `showsAsEmptyCenter` buradan bölünmüş merkezleri
   *  (yalnız EASTAFRICA) eliyordu; o merkez 2026-09-10'da kapsamdan
   *  çıktığı için süzgeç ispatlanabilir biçimde ölü kaldı ve kaldırıldı —
   *  liste zaten `REPORT_COST_CENTER_LIST`ten türüyor. */
  const allCanonicalCenters = React.useMemo(
    () =>
      [
        ...new Set(
          (centerScope === "all"
            ? [...REPORT_COST_CENTER_LIST]
            : [...centerScope]
          ).map((c) => costCenterLabel(c)),
        ),
      ].sort(),
    [centerScope],
  );
  const emptyCenters = showEmptyCenters ? allCanonicalCenters : undefined;

  const [sort, setSort] = React.useState<FixedCostSort>({
    field: "category",
    direction: "asc",
  });
  // Kolon sırası kullanıcının tercihidir; ilk render'da localStorage'dan
  // okunur, her sürüklemede geri yazılır.
  const [columns, setColumns] = React.useState(() => applyColumnOrder(readColumnOrder()));

  /* ── Gösterge kartları açık mı? ──────────────────────────────────────
     Masaüstünde dört kart ~130px yer kaplıyor; dönemi bir kez okuyup
     tabloda çalışan kullanıcı için o yer tablonundur. Tercih bu tarayıcıda
     hatırlanır ve ÜÇ SEKMEDE ORTAKtır (kartlar üçünde de aynı şeridin aynı
     yerinde). Telefonu ilgilendirmez: orada tek çubuk + çekmece var. */
  const [kpiVisible, setKpiVisible] = React.useState(readKpiVisible);
  const toggleKpi = React.useCallback(() => {
    setKpiVisible((v) => {
      writeKpiVisible(!v);
      return !v;
    });
  }, []);

  const handleReorder = React.useCallback((fields: FixedCostField[]) => {
    writeColumnOrder(fields);
    setColumns(applyColumnOrder(fields));
  }, []);

  const resetColumns = React.useCallback(() => {
    clearColumnOrder();
    setColumns(applyColumnOrder([]));
  }, []);

  /* ── Gruplu iki sekmenin kolon sırası ────────────────────────────────
     Gerçekleşen'in kolon sırası gibi bu tarayıcıda hatırlanır ama AYRI
     anahtarlarda: kolon kümeleri farklı, tek anahtarda tutmak bir sekmenin
     sırasını ötekinde anlamsız kılardı. Etiket kolonu listede yok — ağacın
     omurgası, sürüklenmez. */
  const [pnlColumns, setPnlColumns] = React.useState(() =>
    applyGroupedOrder(PNL_DEFAULT_COLUMNS, readGroupedOrder(PNL_ORDER_KEY)),
  );
  const handlePnlReorder = React.useCallback((fields: string[]) => {
    writeGroupedOrder(PNL_ORDER_KEY, fields);
    setPnlColumns(applyGroupedOrder(PNL_DEFAULT_COLUMNS, fields));
  }, []);

  const [plannedColumns, setPlannedColumns] = React.useState(() =>
    applyGroupedOrder(PLANNED_TREE_COLUMNS, readGroupedOrder(PLANNED_ORDER_KEY)),
  );
  const handlePlannedReorder = React.useCallback((fields: string[]) => {
    writeGroupedOrder(PLANNED_ORDER_KEY, fields);
    setPlannedColumns(applyGroupedOrder(PLANNED_TREE_COLUMNS, fields));
  }, []);

  const [budgetColumns, setBudgetColumns] = React.useState(() =>
    applyGroupedOrder(BUDGET_TREE_COLUMNS, readGroupedOrder(BUDGET_ORDER_KEY)),
  );
  const handleBudgetReorder = React.useCallback((fields: string[]) => {
    writeGroupedOrder(BUDGET_ORDER_KEY, fields);
    setBudgetColumns(applyGroupedOrder(BUDGET_TREE_COLUMNS, fields));
  }, []);

  /** Sıra bozulduysa sekmenin kendi kaydını siler — düğme üç sekmede de
   *  aynı yerde, aynı cümleyle. */
  const resetActiveOrder = React.useCallback(() => {
    if (tab === "budget") {
      clearGroupedOrder(BUDGET_ORDER_KEY);
      setBudgetColumns(applyGroupedOrder(BUDGET_TREE_COLUMNS, []));
      return;
    }
    if (tab === "planned") {
      clearGroupedOrder(PLANNED_ORDER_KEY);
      setPlannedColumns(applyGroupedOrder(PLANNED_TREE_COLUMNS, []));
      return;
    }
    if (tab === "pnl") {
      clearGroupedOrder(PNL_ORDER_KEY);
      setPnlColumns(applyGroupedOrder(PNL_DEFAULT_COLUMNS, []));
      return;
    }
    clearColumnOrder();
    setColumns(applyColumnOrder([]));
  }, [tab]);

  /* ── Arama ── */
  const [query, setQuery] = React.useState("");
  // Her tuş vuruşu input'u günceller; süzme ve işaretleme ertelenmiş değeri
  // okur — zamanlayıcı debounce'una gerek kalmadan yazma akıcı kalır.
  const deferredQuery = React.useDeferredValue(query);
  // Aramanın kapsamı: tüm kolonlar ya da TEK bir kolon. Aynı kelime birden
  // çok kolonda geçtiğinde "hepsinde ara" işe yaramıyor.
  const [scope, setScope] = React.useState<SearchScope>(SCOPE_ALL);
  const searchRef = React.useRef<HTMLInputElement>(null);

  // Samanlık veri başına BİR KEZ katlanır. Kapsam "tümü" ise 13 kolonun
  // görünen metni; tek kolon seçiliyse yalnızca o kolon — böylece daraltma
  // filtreleme anında değil, samanlığın kendisinde olur.
  // Ham tutar rakamı da eklenir ("1234.56" yazan, ekranda "$1.234,56"
  // basılan hücreyi bulsun).
  const haystacks = React.useMemo(() => {
    if (scope === SCOPE_ALL) {
      return rows.map((r) =>
        foldTr(
          ALL_FIELDS.map((f) => cellText(r, f)).join("\n") + "\n" + String(r.amountUsd),
        ),
      );
    }
    const field = scope as FixedCostField;
    return rows.map((r) =>
      foldTr(
        field === "amountUsd"
          ? cellText(r, field) + "\n" + String(r.amountUsd)
          : cellText(r, field),
      ),
    );
    // `locale` gövdede geçmez ama cellText tutarı getNumberLocale ile basar —
    // dil değişince samanlık yeniden katlanmazsa süzgeç, EKRANDAKİ biçimle
    // değil eski dilin biçimiyle arar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, scope, locale]);

  const tokens: QueryGroups = React.useMemo(
    () =>
      foldTr(deferredQuery)
        .split("|")
        .map((g) => g.trim().split(/\s+/).filter(Boolean))
        .filter((g) => g.length > 0),
    [deferredQuery],
  );

  // Satır, gruplardan BİRİNİN her kelimesini içeriyorsa eşleşir (bkz.
  // `matchGroups`); boş sorgu hızlı yoldan döner.
  const filteredRows = React.useMemo(() => {
    if (tokens.length === 0) return rows;
    return rows.filter((_, i) => matchGroups(haystacks[i], tokens));
  }, [rows, haystacks, tokens]);

  const sortedRows = React.useMemo(
    () => sortFixedCostRows(filteredRows, sort),
    [filteredRows, sort],
  );

  const searchActive = tokens.length > 0;
  // Tek karakterlik kelime eşleşmeye sayılır ama işaretlenmez — her "a"
  // harfinin boyanması okumayı bozar, bulmayı kolaylaştırmaz.
  const highlightTokens = React.useMemo(
    () => tokens.flat().filter((tk) => tk.length >= 2),
    [tokens],
  );

  /* ── Bütçe sekmesinin dilimi ── */
  // Gerçekleşen tarafın deseni birebir: samanlık veri başına BİR KEZ
  // katlanır, süzme onun üstünde çalışır, KPI · tablo · tfoot · Excel hep
  // AYNI dilimi okur — ekrandaki hiçbir sayı bir diğeriyle çelişemez.
  const budgetHaystacks = React.useMemo(() => {
    const fields = BUDGET_COLUMNS.map((c) => c.field);
    if (scope === SCOPE_ALL) {
      return budgetRows.map((r) =>
        foldTr(fields.map((f) => budgetCellText(r, f, locale)).join("\n")),
      );
    }
    const field = scope as BudgetField;
    return budgetRows.map((r) => foldTr(budgetCellText(r, field, locale)));
  }, [budgetRows, scope, locale]);

  const filteredBudgetRows = React.useMemo(() => {
    if (tokens.length === 0) return budgetRows;
    return budgetRows.filter((_, i) => matchGroups(budgetHaystacks[i], tokens));
  }, [budgetRows, budgetHaystacks, tokens]);

  // Ağaç: mali yıl → maliyet merkezi → kategori → ay. Sıralama ağacın
  // KENDİ kuralıdır (her kademede tutar azalan), kolon başlığından
  // değiştirilmez — gruplu bir tabloda kolon sıralaması grubu bozar.
  const budgetTree = React.useMemo(
    () => groupBudgetRows(filteredBudgetRows),
    [filteredBudgetRows],
  );

  // Excel çıktısı DÜZ kalır: ağacı hücre hücre yazmak yerine kaynağın
  // kendisini verir, kullanıcı orada kendi pivotunu kurar.
  const flatBudgetRows = React.useMemo(
    () =>
      [...filteredBudgetRows].sort(
        (a, b) =>
          a.fiscalPeriod.localeCompare(b.fiscalPeriod) ||
          // Sıralama EKRANDAKİ ada göre: hücreler `budgetCellText` ile
          // etiketli; ham ada göre sıralamak aynı adlı satırları çıktının
          // iki ayrı yerinde kümelerdi.
          costCenterLabel(a.costCenter).localeCompare(costCenterLabel(b.costCenter), "tr") ||
          a.category.localeCompare(b.category, "tr") ||
          a.monthKey.localeCompare(b.monthKey),
      ),
    [filteredBudgetRows],
  );

  const budgetStats: BudgetStats = React.useMemo(() => {
    let total = 0;
    const centers = new Set<string>();
    const categories = new Set<string>();
    const months = new Set<string>();
    const byCenter = new Map<string, number>();
    for (const r of filteredBudgetRows) {
      total += r.monthlyBudgetUsd;
      // Kanonik ad: eski ve yeni yazımı ayrı merkez saymak "kaç merkez"
      // rakamını şişirirdi.
      centers.add(costCenterLabel(r.costCenter));
      categories.add(r.category);
      months.add(r.monthKey);
      const centerName = costCenterLabel(r.costCenter);
      byCenter.set(centerName, (byCenter.get(centerName) ?? 0) + r.monthlyBudgetUsd);
    }
    let topCenter = "";
    let topAmount = -Infinity;
    for (const [name, amt] of byCenter) {
      if (amt > topAmount) {
        topAmount = amt;
        topCenter = name;
      }
    }
    return {
      total,
      // ⚠️ Yıllık bütçe Σ ile TOPLANMAZ: değer planın her aylık satırında
      // tekrar eder. `sumAnnualBudget` tekilleştirip toplar.
      annual: sumAnnualBudget(filteredBudgetRows),
      centers: centers.size,
      categories: categories.size,
      months: months.size,
      topCenter,
    };
  }, [filteredBudgetRows]);

  /* ── Planlanan sekmesinin dilimi ────────────────────────────────────
     Bütçe diliminin BİREBİR aynısı ve bilerek öyle: iki sekme aynı tabloyu,
     aynı ağacı ve aynı KPI'ları kullanıyor. Ayrı memo'lar, çünkü kaynak
     dizi ayrı — tek hat paylaşılsaydı sekme değişiminde biri diğerinin
     satırlarını bir kare boyunca gösterirdi. */
  const plannedHaystacks = React.useMemo(() => {
    /* ⚠️ `PLANNED_COLUMNS`, `BUDGET_COLUMNS` DEĞİL: bu sekmede fazladan
       bir "Açıklama" kolonu var ve samanlık ondan beslenmezse ekranda
       görünen bir metin aranamaz olur. */
    const fields = PLANNED_COLUMNS.map((c) => c.field);
    if (scope === SCOPE_ALL) {
      return plannedRows.map((r) =>
        foldTr(fields.map((f) => budgetCellText(r, f, locale)).join("\n")),
      );
    }
    const field = scope as BudgetField;
    return plannedRows.map((r) => foldTr(budgetCellText(r, field, locale)));
  }, [plannedRows, scope, locale]);

  const filteredPlannedRows = React.useMemo(() => {
    if (tokens.length === 0) return plannedRows;
    return plannedRows.filter((_, i) => matchGroups(plannedHaystacks[i], tokens));
  }, [plannedRows, plannedHaystacks, tokens]);

  const plannedTree = React.useMemo(
    () => groupBudgetRows(filteredPlannedRows),
    [filteredPlannedRows],
  );

  const flatPlannedRows = React.useMemo(
    () =>
      [...filteredPlannedRows].sort(
        (a, b) =>
          a.fiscalPeriod.localeCompare(b.fiscalPeriod) ||
          costCenterLabel(a.costCenter).localeCompare(costCenterLabel(b.costCenter), "tr") ||
          a.category.localeCompare(b.category, "tr") ||
          a.monthKey.localeCompare(b.monthKey),
      ),
    [filteredPlannedRows],
  );

  const plannedStats: BudgetStats = React.useMemo(() => {
    let total = 0;
    const centers = new Set<string>();
    const categories = new Set<string>();
    const months = new Set<string>();
    const byCenter = new Map<string, number>();
    for (const r of filteredPlannedRows) {
      total += r.monthlyBudgetUsd;
      centers.add(costCenterLabel(r.costCenter));
      categories.add(r.category);
      months.add(r.monthKey);
      const centerName = costCenterLabel(r.costCenter);
      byCenter.set(centerName, (byCenter.get(centerName) ?? 0) + r.monthlyBudgetUsd);
    }
    let topCenter = "";
    let topAmount = -Infinity;
    for (const [name, amt] of byCenter) {
      if (amt > topAmount) {
        topAmount = amt;
        topCenter = name;
      }
    }
    return {
      // ⚠️ Yıllık burada da Σ ile TOPLANMAZ: `plannedCosts.ts` yıllık tutarı
      // planın her satırına TEKRAR EDEREK yazıyor (bütçedeki alanın
      // davranışını taklit ederek), `sumAnnualBudget` tekilleştirip topluyor.
      total,
      annual: sumAnnualBudget(filteredPlannedRows),
      centers: centers.size,
      categories: categories.size,
      months: months.size,
      topCenter,
    };
  }, [filteredPlannedRows]);

  /* ── P&L sekmesinin dilimi ── */
  // Arama merkez · kategori · HAREKET metninde eşleşir; hareket eşleşirse
  // kategori TÜM toplamlarıyla kalır, yalnız kuyu süzülür (fark doğru kalır).
  const pnlSummary = React.useMemo(
    () =>
      composePnlSummary({
        budgetRows,
        actualRows: pnlActualRows,
        plannedRows,
        from: budgetWindow.from,
        to: budgetWindow.to,
        emptyCenters,
        tokens,
        scope,
        overspentOnly,
      }),
    [budgetRows, pnlActualRows, plannedRows, budgetWindow.from, budgetWindow.to, tokens, emptyCenters, scope, overspentOnly],
  );

  /* ── Sekmeye göre arama kapsamı ── */
  // Kapsam, yeni sekmenin kolonları arasında yoksa "Tümü"ne düşer; körü
  // körüne sıfırlanmaz ("Maliyet Merkezi" üç sekmede de var ve korunur).
  const scopeColumns = React.useMemo(() => {
    // Planlanan sekmesi kendi etiketleriyle: alanlar bütçeyle aynı ama
    // kapsam çipinde "Aylık Bütçe" yazmak, o sekmede olmayan bir kolonun
    // adını okutur (bkz. plannedLabels.ts).
    if (tab === "planned") return PLANNED_COLUMNS;
    if (tab === "budget") return BUDGET_COLUMNS;
    if (tab === "pnl") return PNL_SCOPE_COLUMNS;
    return columns;
  }, [tab, columns]);

  const handleTabChange = React.useCallback(
    (next: FcTab) => {
      setTab(next);
      // Bütçe'de seçilmiş ileri bir tarih, ileri tarihe izin vermeyen bir
      // sekmeye geçerken bugüne çekilir — yoksa Gerçekleşen ay ay boş
      // tarama yapardı.
      if (next !== "budget") setRange((r) => clampRange(r.from, r.to));
      // Planlanan kendi kolon kümesini kullanır (Açıklama yalnız orada var);
      // `columns`a düşseydi o kapsam sekmeye girerken sessizce sıfırlanırdı.
      const cols =
        next === "budget"
          ? BUDGET_COLUMNS
          : next === "planned"
            ? PLANNED_COLUMNS
            : next === "pnl"
              ? PNL_SCOPE_COLUMNS
              : columns;
      setScope((s) =>
        s === SCOPE_ALL || cols.some((c) => c.field === s) ? s : SCOPE_ALL,
      );
    },
    [columns],
  );

  // "/" her yerden aramaya odaklar — bir giriş alanı odaktayken değil.
  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      e.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* ── KPI ── */
  const stats = React.useMemo(() => {
    let total = 0;
    const companies = new Set<string>();
    const vouchers = new Set<string>();
    for (const r of filteredRows) {
      total += r.amountUsd;
      companies.add(r.companyCode);
      vouchers.add(`${r.companyCode}|${r.voucher}`);
    }
    // Şirket sayısı "harcaması OLAN şirket"tir, kapsamdaki şirket sayısı
    // değil — bu yüzden 10/25 gibi gösterilir. Kapsamdaki 25 şirketin
    // hepsinin her dönemde bu dört kategoride gideri olmuyor (ölçüldü:
    // son 12 ayda GANA/NOVA/TGAN'ın giderleri raporun maliyet merkezi
    // listesi dışında kalıyor, MESQ/SAMA'nın hiç gideri yok).
    const accounts = new Set<string>();
    const byCompany = new Map<string, number>();
    for (const r of filteredRows) {
      accounts.add(r.account);
      byCompany.set(r.companyName, (byCompany.get(r.companyName) ?? 0) + r.amountUsd);
    }
    let topCompany = "";
    let topAmount = -Infinity;
    for (const [name, amt] of byCompany) {
      if (amt > topAmount) {
        topAmount = amt;
        topCompany = name;
      }
    }
    return {
      total,
      companies: companies.size,
      vouchers: vouchers.size,
      accounts: accounts.size,
      topCompany,
      // Ortalamalar sıfıra bölünmez: boş dilimde alt satır hiç basılmaz.
      avgPerRow: filteredRows.length ? total / filteredRows.length : 0,
      rowsPerVoucher: vouchers.size ? filteredRows.length / vouchers.size : 0,
    };
  }, [filteredRows]);

  const usdCompact = React.useMemo(
    () =>
      new Intl.NumberFormat(getNumberLocale(), {
        style: "currency",
        currency: "USD",
        notation: "compact",
        maximumFractionDigits: 1,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale],
  );

  const buildExcelSheets = React.useCallback((): ExcelSheetSpec[] => {
    // Başlık satırı `getFieldLabel` ile üretiliyor ve bizim alan adlarımız
    // orada tanımlı değil (o eşleme mserp_* içindir) — bu yüzden satırları
    // doğrudan görünen kolon adlarıyla kuruyoruz. Kolonlar EKRANDAKİ sırayla
    // gezilir ve EKRANDAKİ dilim yazılır: arama açıkken dosya da süzülür
    // (adı bunu söyler — bkz. fileNameBase).
    const labels = columns.map((c) => t(c.labelKey));
    return [
      {
        name: t("fc.title"),
        columns: labels,
        rows: sortedRows.map((r) =>
          Object.fromEntries(
            columns.map((c, i) => [
              labels[i],
              // Tutar ve gün farkı Excel'de SAYI kalmalı (toplanabilsin);
              // gerisi tabloda göründüğü gibi metin.
              c.field === "amountUsd" || c.field === "dayDiff"
                ? (r[c.field] as number)
                : cellText(r, c.field),
            ]),
          ),
        ),
      },
    ];
  }, [columns, sortedRows, t]);

  // Bütçe çıktısı da tablonun kolon sırasını izler ve EKRANDAKİ dilimi
  // yazar; tutarlar SAYI kalır (Excel'de toplanabilsin), gerisi metin.
  const buildBudgetSheets = React.useCallback((): ExcelSheetSpec[] => {
    const labels = BUDGET_COLUMNS.map((c) => t(c.labelKey));
    return [
      {
        name: t("fc.tab.budget"),
        columns: labels,
        rows: flatBudgetRows.map((r) =>
          Object.fromEntries(
            BUDGET_COLUMNS.map((c, i) => [
              labels[i],
              c.field === "monthlyBudgetUsd" || c.field === "annualBudgetUsd"
                ? (r[c.field] as number)
                : budgetCellText(r, c.field, locale),
            ]),
          ),
        ),
      },
    ];
  }, [flatBudgetRows, t, locale]);

  /* Planlanan çıktısı bütçeninkinin aynısı — aynı kolonlar, aynı dilim,
     yalnız sayfa adı ve kaynak dizi farklı. */
  const buildPlannedSheets = React.useCallback((): ExcelSheetSpec[] => {
    const labels = PLANNED_COLUMNS.map((c) => t(c.labelKey));
    return [
      {
        name: t("fc.tab.planned"),
        columns: labels,
        rows: flatPlannedRows.map((r) =>
          Object.fromEntries(
            PLANNED_COLUMNS.map((c, i) => [
              labels[i],
              c.field === "monthlyBudgetUsd" || c.field === "annualBudgetUsd"
                ? (r[c.field] as number)
                : budgetCellText(r, c.field, locale),
            ]),
          ),
        ),
      },
    ];
  }, [flatPlannedRows, t, locale]);

  // P&L İKİ sayfa yazar: özet (merkez + kategori kademeleri) ve altındaki
  // hareketler — dosya kendi içinde mutabık kılınabilsin.
  const buildPnlSheets = React.useCallback((): ExcelSheetSpec[] => {
    const L = {
      level: t("fc.pnl.col.level"),
      label: t("fc.pnl.col.label"),
      annual: t("fc.pnl.col.annual"),
      budget: budgetWindow.singleMonth
        ? t("fc.pnl.col.budgetMonth")
        : t("fc.pnl.col.budgetPeriod"),
      /* Ekran ve sunumla AYNI kolon kümesi: fark artık
         `bütçe − planlanan − gerçekleşen` ve planlanan kolonu olmayan bir
         dökümde o çıkarma hesap hatası gibi okunurdu. */
      projected: t("fc.pnl.col.projected"),
      actual: t("fc.pnl.col.actual"),
      variance: t("fc.pnl.col.variance"),
      pct: t("fc.pnl.col.variancePct"),
    };
    const summaryCols = [L.level, L.label, L.annual, L.budget, L.projected, L.actual, L.variance, L.pct];
    const summaryRows: Record<string, string | number>[] = [];
    for (const c of pnlSummary.centers) {
      summaryRows.push({
        [L.level]: t("fc.pnl.level.center"),
        [L.label]: c.costCenter,
        [L.annual]: c.annualBudgetUsd,
        [L.budget]: c.periodBudgetUsd,
        [L.projected]: c.projectedUsd,
        [L.actual]: c.actualUsd,
        [L.variance]: c.varianceUsd,
        [L.pct]: c.variancePct === null ? "—" : Math.round(c.variancePct),
      });
      for (const cat of c.categories) {
        summaryRows.push({
          [L.level]: t("fc.pnl.level.category"),
          // Kategori de ETİKETLİ: merkez etiketli basılıyor, aynı hücrede
          // ham bir kategori durmamalı (`cellText`ten geçmeyen tek yer).
          [L.label]: `${c.costCenter} · ${categoryLabel(cat.category)}`,
          [L.annual]: cat.annualBudgetUsd,
          [L.budget]: cat.periodBudgetUsd,
          [L.projected]: cat.projectedUsd,
          [L.actual]: cat.actualUsd,
          [L.variance]: cat.varianceUsd,
          [L.pct]: cat.variancePct === null ? "—" : Math.round(cat.variancePct),
        });
      }
    }
    summaryRows.push({
      [L.level]: "",
      [L.label]: t("fc.pnl.total"),
      [L.annual]: pnlSummary.totals.annualBudgetUsd,
      [L.budget]: pnlSummary.totals.periodBudgetUsd,
      [L.projected]: pnlSummary.totals.projectedUsd,
      [L.actual]: pnlSummary.totals.actualUsd,
      [L.variance]: pnlSummary.totals.varianceUsd,
      [L.pct]:
        pnlSummary.totals.variancePct === null
          ? "—"
          : Math.round(pnlSummary.totals.variancePct),
    });

    const txCols = columns.map((c) => t(c.labelKey));
    const txRows = pnlSummary.centers.flatMap((c) =>
      c.categories.flatMap((cat) =>
        cat.rows.map((r) =>
          Object.fromEntries(
            columns.map((col, i) => [
              txCols[i],
              col.field === "amountUsd" || col.field === "dayDiff"
                ? (r[col.field] as number)
                : cellText(r, col.field),
            ]),
          ),
        ),
      ),
    );

    return [
      { name: t("fc.pnl.sheet.summary"), columns: summaryCols, rows: summaryRows },
      { name: t("fc.tab.actual"), columns: txCols, rows: txRows },
    ];
  }, [pnlSummary, columns, budgetWindow.singleMonth, t]);

  /* ── Sekmeye göre araç çubuğu ── */
  const activeSheets =
    tab === "budget"
      ? buildBudgetSheets
      : tab === "planned"
        ? buildPlannedSheets
        : tab === "pnl"
          ? buildPnlSheets
          : buildExcelSheets;
  const activeFileName =
    tab === "budget"
      ? `tyrotrade-sabit-giderler-butce-${budgetWindow.from}_${budgetWindow.to}`
      : tab === "planned"
        ? `tyrotrade-sabit-giderler-planlanan-${plannedWindow.from}_${plannedWindow.to}`
      : tab === "pnl"
        ? `tyrotrade-sabit-giderler-pnl-${budgetWindow.from}_${budgetWindow.to}`
        : `tyrotrade-sabit-giderler-${range.from}_${range.to}`;
  // Yenile aktif sekmenin kaynaklarını tazeler ve ilerlemeyi sağ altta anlatır (`useRefreshFeedback`).
  const src = (label: string, h: { isLoading: boolean; isRefetching: boolean; error: string | null; rows: unknown[] }, ratio?: number) =>
    ({ label: t(label), fetching: h.isLoading || h.isRefetching, error: h.error, rows: h.rows.length, ratio });
  const lines = (h: typeof pnlActual) => src("fc.refresh.step.lines", h, h.isLoading || h.isRefetching ? h.progressInfo.ratio : undefined);
  const actualHook = { isLoading, isRefetching, error, rows: allRows, progressInfo };
  const refreshSources = tab === "budget" ? [src("fc.refresh.step.budget", budget)] : tab === "planned" ? [src("fc.refresh.step.planned", planned)]
    : tab === "pnl" ? [src("fc.refresh.step.budget", budget), src("fc.refresh.step.planned", planned), lines(pnlActual)] : [lines(actualHook as typeof pnlActual)];
  const startRefresh = useRefreshFeedback(refreshSources, t);
  const activeRefresh = React.useCallback(() => startRefresh(() => {
    if (tab === "budget" || tab === "pnl") budget.refresh();
    if (tab === "planned" || tab === "pnl") planned.refresh();
    if (tab === "pnl") pnlActual.refresh();
    if (tab === "actual") refresh();
  }), [startRefresh, tab, budget, planned, pnlActual, refresh]);
  // Süzgeçsiz merkez sayısı — eşleşme sayacının paydası. Aramadan
  // etkilenmemiş özet ayrıca hesaplanmaz; sayaç yalnızca "kaç merkezden
  // kaçı" der.
  const pnlCenterTotal = React.useMemo(
    () =>
      buildFixedCostsPnl(
        budgetRows,
        pnlActualRows,
        monthKeysBetween(budgetWindow.from, budgetWindow.to),
        emptyCenters,
      ).centers.length,
    [budgetRows, pnlActualRows, budgetWindow.from, budgetWindow.to, emptyCenters],
  );

  // ⚠️ P&L'de İKİ TARAF DA gerekir. Eskiden `budget.fetchedAt ??
  // pnlActual.fetchedAt` yazıyordu ve bu, bütçe sorgusu 403 ile
  // düştüğünde sayfayı sessizce YANILTICI hâle getiriyordu: gerçekleşen
  // geldiği için sahne açılmıyor, ağaç BOŞ bir bütçeyle hesaplanıyor ve
  // ekranda "0 bütçe, her merkez aşımda, fark = −harcamanın tamamı"
  // yazıyordu. Sahada tam olarak bu görüldü.
  //
  // "Soramadık ≠ veri yok" kuralının bu sayfadaki karşılığı: eksik yanı
  // olan bir karşılaştırma karşılaştırma değildir, hata ekranıdır.
  const activeFetchedAt =
    tab === "budget"
      ? budget.fetchedAt
      : tab === "planned"
        ? planned.fetchedAt
        : tab === "pnl"
        ? budget.fetchedAt !== null && pnlActual.fetchedAt !== null
          ? Math.max(budget.fetchedAt, pnlActual.fetchedAt)
          : null
        : fetchedAt;

  const activeBusy =
    tab === "budget"
      ? budget.isLoading || budget.isRefetching
      : tab === "planned"
        ? planned.isLoading || planned.isRefetching
        : tab === "pnl"
        ? budget.isLoading || budget.isRefetching || pnlActual.isLoading || pnlActual.isRefetching
        : isLoading || isRefetching;

  /* ── Yükleme sahnesi ── */
  /* ── Sekmeye göre yükleme / hata hâli ── */
  const activeLoading =
    tab === "budget"
      ? budget.isLoading
      : tab === "planned"
        ? planned.isLoading
        : tab === "pnl"
        ? budget.isLoading || pnlActual.isLoading
        : isLoading;
  const activeRefetching =
    tab === "budget"
      ? budget.isRefetching
      : tab === "planned"
        ? planned.isRefetching
        : tab === "pnl"
        ? budget.isRefetching || pnlActual.isRefetching
        : isRefetching;
  const activeError =
    tab === "budget"
      ? budget.error
      : tab === "planned"
        ? planned.error
        : tab === "pnl"
        ? (budget.error ?? pnlActual.error)
        : error;
  // "İlk hata" = elde HİÇ veri yokken düşen istek: sahne gösterilir.
  // Yenileme hatası eldeki satırların üstüne şerit olarak biner.
  const activeInitialError = activeFetchedAt === null ? activeError : null;

  /**
   * SUNUM ÇIKTISI — elle hazırlanan PowerPoint'in yerini alır.
   *
   * ⚠️ `activeFetchedAt`TEN SONRA tanımlanmak ZORUNDA: bağımlılık dizisinde
   * adı geçen bir `const`, tanımından önce değerlendirilirse render anında
   * `ReferenceError` atar — yani beyaz ekran.
   *
   * Kaynak dilim ekranınkiyle AYNI: yetki kapsamı, tarih penceresi ve arama
   * aynen geçerli. Ayrı bir sorgu, sunumun ekranla sessizce ayrışması
   * demekti — ve belge bu süzgeçleri parametre kaydında SÖYLER.
   */
  /* Sunum HAZIRLANIYOR mu — düğmede görünür. Başka sekmeden indirilirken
     dört sorgu birden gidiyor (bütçe · gerçekleşen · plan · mali yıl
     başı) ve tıklamayla dosya arasında saniyeler geçebiliyor; hiçbir
     işaret vermezsek kullanıcı düğmeye tekrar basar. */
  const [presBusy, setPresBusy] = React.useState(false);

  const handlePresentation = React.useCallback(async (kind: "html" | "pptx") => {
    setPresBusy(true);
    /* İlerleme UYGULAMANIN KENDİ TOASTUYLA anlatılır — veri yenilemedeki
       kutunun aynısı (`startRefreshToast`). Düğmenin içine sıkıştırılmış
       bir "Hazırlanıyor…" etiketi iki adımı (veri çekimi · belge kurma)
       ayırt edemiyordu ve dosya inince hiçbir şey söylemiyordu. Toast
       ikisini de söyler ve bittiğinde dosya adını verir. */
    const kindLabel = t(kind === "pptx" ? "fc.pres.toast.pptx" : "fc.pres.toast.html");
    const toast = startRefreshToast({ title: t("fc.pres.toast.title") });
    toast.progress({ label: `${kindLabel} · ${t("fc.pres.toast.step.data")}`, step: 1, totalSteps: 2, fraction: 0.1 });
    try {
    /* ÖNGÖRÜ BÖLÜMÜNÜN VERİSİ BURADA ÇEKİLİR, sekmeye bakılmaksızın.
       Bir dönem `tab === "planned"` şartına bağlıydı ve Bütçe vs
       Gerçekleşen'den indiren kullanıcı bölümü BOŞ görüyordu (bildirilen
       hata). Sayfa açılışına bağlamak da doğru değil: mali yıl başından
       bugüne fiş taraması pahalı ve sunum indirmeyen kullanıcı onu
       ödememeli. Doğru yer TIKLAMA anı. */
    /* ⚠️ SUNUM HANGİ SEKMEDEN İNDİRİLİRSE İNDİRİLSİN AYNI ÇIKTIYI
       ÜRETİR (istek üzerine). Ekranda P&L verisi yalnız Bütçe vs
       Gerçekleşen sekmesinde çekiliyor (`enabled: tab === "pnl"`);
       Gerçekleşen ya da Planlanan'dayken `pnlSummary` BOŞ olurdu ve
       rapor tablosuz çıkardı. Eksikse burada çekilip özet yeniden
       kuruluyor — ekranla aynı fonksiyondan (`composePnlSummary`), iki
       kopya zamanla ayrışmasın diye. */
    /* ⚠️ **SUNUM AŞIM SÜZGECİNİ UYGULAMAZ** (2026-09-21).
       `?over=1` bir GÖRÜNÜM süzgeci: kullanıcı bir uyarıdan gelip "hangi
       merkezler aştı" diye bakıyor. Sunum ise bir RAPOR ve başkasına
       gidiyor; aşımı olmayan merkezleri sessizce atan, üstelik bunu
       hiçbir yerde yazmayan bir "Sabit Gider Raporu" okuyanı yanıltırdı.
       Ekranda süzgeç AÇIKKEN indirilse bile rapor TAM çıkar.

       ⚠️ Excel çıktısı TERSİ — o "ne görüyorsam o" ve ekrandaki özeti
       izlemeye devam ediyor (arama süzgecinde de öyle); süzgecin
       varlığı tablonun hemen üstünde yazılı, indiren kişi onu okuyor.

       ⚠️ Yeniden kurmak BEDAVA: P&L sekmesindeyken satırlar zaten
       bellekte, yeni bir çekim YOK. */
    let summary = overspentOnly
      ? composePnlSummary({
          budgetRows,
          actualRows: pnlActualRows,
          plannedRows,
          from: budgetWindow.from,
          to: budgetWindow.to,
          emptyCenters,
          tokens,
          scope,
          overspentOnly: false,
        })
      : pnlSummary;
    if (tab !== "pnl") {
      try {
        const [b, a2, pnlPlan] = await Promise.all([
          fetchBudgetCosts(range.from, range.to),
          fetchFixedCosts(budgetWindow.from, budgetWindow.to),
          fetchPlannedCosts(range.from, range.to),
        ]);
        summary = composePnlSummary({
          budgetRows: scopeRowsByCostCenter(b.rows, access),
          actualRows: scopeRowsByCostCenter(a2.rows, access),
          /* Sunumdaki PLANLANAN kolonu da rapor ayının planından gelir —
             öngörü bölümünün SONRAKİ ay planıyla karıştırılmamalı. */
          plannedRows: scopeRowsByCostCenter(pnlPlan.rows, access),
          from: budgetWindow.from,
          to: budgetWindow.to,
          emptyCenters,
          tokens,
          scope,
          /* Bkz. aşağıdaki "SUNUM AŞIM SÜZGECİNİ UYGULAMAZ" notu. */
          overspentOnly: false,
        });
      } catch {
        /* Çekim düşerse ekrandaki (muhtemelen boş) özetle devam edilir —
           sunumu tamamen düşürmek daha kötü olurdu. */
      }
    }

    /* ── SONRAKİ AYIN ÖZETİ — künyeden hemen önce ────────────────────
       Eski "ÖNGÖRÜ" tablosu (kalan bütçe · plan · kalan) KALDIRILDI
       (2026-09-04, istek üzerine). Yerine SONRAKİ AY, raporun kendi
       ÖZET sayfasının birebir aynısıyla anlatılıyor: aynı kolonlar, aynı
       gruplama, aynı fark kuralı — okuyan Ağustos'ta hangi tabloyu
       okuduysa Eylül'de de onu okuyor, ikinci bir tablo dili öğrenmiyor.

       ⚠️ AYNI ÜRETİCİDEN geçer (`composePnlSummary`): sonraki ayın
       kolonları ekrandakinden ayrışamasın. Pencere sonraki ayın tamamı,
       yani gerçekleşen genelde BOŞ (ay yaşanmadı) ve tabloyu bütçe ile
       plan taşır — fark `bütçe − planlanan − gerçekleşen` olduğu için
       plan bütçeyi aşan merkez kırmızı çıkar, ki bu sayfanın amacı da o.

       ⚠️ ARAMA SÜZGECİ UYGULANMAZ (`tokens: []`): kullanıcının seçili ay
       için yazdığı arama sonraki ayın özetini süzerse sayfa sessizce
       eksik çıkar; bu bölüm bir GELECEK görünümüdür, filtrelenmiş bir
       kesit değil. */
    let nextSummary: PnlSummary | null = null;
    try {
      /* ⚠️ ÜÇÜNCÜ PENCERE HESABI — ve BUGÜNDE KESİLİYORDU (2026-09-11,
         sahada bildirildi: "eylül filtresiyle indirdim, son sayfada Ekim
         başlığı altında eylülün planı geliyor"). Fetch'lerin içindeki
         kırpma aynı gün düzeltilmişti ama BURASI, onlara Ekim yerine zaten
         EYLÜL tarihleri veriyordu: `budgetMonthWindow` üçüncü argüman
         verilmeyince `clampRange`in varsayılan üst sınırını (BUGÜN)
         kullanıyor ve sonraki ay geleceğe düşüyor.

         Aynı argümanın ÜÇ yerde hesaplanmasının bedeli: iki yeri düzeltmek
         yetmedi. Pencereyi hesaplayan her yer `futureMaxIso()` geçmek
         ZORUNDA — plan ve bütçe gelecek ayları taşıyor. */
      const nextWindow = budgetMonthWindow(
        forecastRange.planFrom,
        forecastRange.planTo,
        futureMaxIso(),
      );
      const [nb, np, na] = await Promise.all([
        fetchBudgetCosts(nextWindow.from, nextWindow.to),
        fetchPlannedCosts(nextWindow.from, nextWindow.to),
        fetchFixedCosts(nextWindow.from, nextWindow.to),
      ]);
      nextSummary = composePnlSummary({
        budgetRows: scopeRowsByCostCenter(nb.rows, access),
        actualRows: scopeRowsByCostCenter(na.rows, access),
        plannedRows: scopeRowsByCostCenter(np.rows, access),
        from: nextWindow.from,
        to: nextWindow.to,
        /* ⚠️ ÖNGÖRÜ BÖLÜMÜNDE BOŞ MERKEZ YOK (2026-09-11, istek üzerine).
           "Boş merkezleri göster" SEÇİLİ AYA ait bir okuma tercihidir;
           sonraki ayın bölümüne taşınınca hiç verisi olmayan bir ay bile
           sıfır dolu bir tabloyla çiziliyordu. Bölüm gerçek veriye bakar
           (bkz. `presentationExport`'taki `hasNextData`). */
        emptyCenters: undefined,
        /* Bkz. "SUNUM AŞIM SÜZGECİNİ UYGULAMAZ". */
        overspentOnly: false,
        tokens: [],
        scope: SCOPE_ALL,
      });
    } catch {
      /* Bölüm olmadan da rapor geçerlidir: `null` ise hiç çizilmez.
         Sunumu tamamen düşürmek, elde olan onca tabloyu da götürürdü. */
    }
    /* Çıktı AÇIK TEMALIDIR (kâğıda basılıyor) ama renkleri o an ekranda ne
       varsa oradan okuyoruz. Koyu temada `.dark` bir an için kaldırılıp
       token'lar açık tema değerleriyle çözülür ve hemen geri konur —
       senkron, arada boyama yok. */
    const raw = readLightBrand();
    const payload = {
      summary,
      /* Sonraki ayın özeti — çekim düşerse `null`, bölüm hiç çizilmez. */
      nextSummary,
      /* Öngörü bölümünün başlığı SONRAKİ ayı söyler; rapor penceresinin
         ayını yazmak Ağustos raporunda "Ağustos öngörüsü" derdi. */
      forecastMonth: forecastRange.planFrom,
      from: budgetWindow.from,
      to: budgetWindow.to,
      /* Bütçe kolonunun başlığı ekranda pencereye göre değişiyor
         ("Aylık Bütçe" / "Dönem Bütçesi"); sunum sabit "Dönem Bütçesi"
         yazıyordu ve tek ay seçiliyken ekranla ayrışıyordu. */
      singleMonth: budgetWindow.singleMonth,
      brand: guardBrand(raw),
      locale,
      t,
      meta: {
        rawFrom: range.from,
        rawTo: range.to,
        companies: REPORT_COMPANIES.length,
        categories: EXPENSE_CATEGORIES.length,
        centerTotal,
        scopedCenters,
        query,
        scopeLabel:
          scope === SCOPE_ALL
            ? t("fc.search.scopeAll")
            : (scopeColumns.find((c) => c.field === scope)?.labelKey
                ? t(scopeColumns.find((c) => c.field === scope)!.labelKey)
                : String(scope)),
        showEmptyCenters,
        fetchedAt: activeFetchedAt,
        // ⚠️ Yalnız GÖRÜNEN AD. Ham UPN bu dosyaya asla yazılmaz: dosya
        // e-postayla dolaşıyor ve kiracıdan çıkabilir.
        preparedBy: access.label,
      },
    } as const;
    toast.progress({ label: `${kindLabel} · ${t("fc.pres.toast.step.build")}`, step: 2, totalSteps: 2, fraction: 0.6 });
    const name = presentationFileName(
      budgetWindow.from,
      budgetWindow.to,
      locale,
      t,
      // Ad, belgenin SON bölümünün ayını da söyler — dosya e-postayla
      // dolaşıyor ve "Ağu 26" tek başına hangi öngörüyü taşıdığını
      // açmadan söylemiyordu. Bölüm çizilmediyse ad da eski hâlinde kalır.
      nextSummary ? forecastRange.planFrom : undefined,
    );
    if (kind === "pptx") {
      /* PPTX bir Blob; HTML yolu bir dize üretiyor. İndirme kabuğu ortak
         olsun diye `downloadPresentation` yalnız HTML'i biliyor, blob
         indirimi burada — iki biçimin tek bir "indir" soyutlamasına
         zorlanması, ikisinin de kendi tipini kaybetmesi demekti. */
      const blob = buildPptx(payload);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${name}.pptx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
      toast.success({ title: t("fc.pres.toast.done"), detail: `${name}.pptx` });
      return;
    }
    downloadPresentation(buildPresentationHtml(payload), name);
    toast.success({ title: t("fc.pres.toast.done"), detail: `${name}.html` });
    } catch {
      /* Belge kurulurken düşen bir şey — veri çekimlerinin kendi
         `catch`leri yukarıda, burası son çare. */
      toast.error({ title: t("fc.pres.toast.failed"), detail: t("fc.pres.toast.failedDetail") });
    } finally {
      setPresBusy(false);
    }
    /* ⚠️ BAĞIMLILIKLAR TAM. Eksik bir bağımlılık burada görsel bir kusur
       değil YANLIŞ RAPOR üretir: `forecastRange` eskimişse sunum, kullanıcı
       dönemi değiştirdikten sonra bile ESKİ sonraki ayı basar. */
  }, [
    pnlSummary,
    budgetWindow.from,
    budgetWindow.to,
    budgetWindow.singleMonth,
    forecastRange.planFrom,
    forecastRange.planTo,
    range.from,
    range.to,
    tab,
    tokens,
    emptyCenters,
    access,
    centerTotal,
    scopedCenters,
    query,
    scope,
    scopeColumns,
    showEmptyCenters,
    activeFetchedAt,
    locale,
    t,
  ]);

  const initialError = activeInitialError !== null;
  const showStage = useStagePresence(activeLoading) || initialError;
  // Sekme paneli gerçekten çiziliyken sekme ona işaret eder (geçiş animasyonunda yok).
  const [panelEl, setPanelEl] = React.useState<HTMLDivElement | null>(null);
  const refetchError = error !== null && fetchedAt !== null;

  const tipDateFmt = React.useMemo(
    () =>
      new Intl.DateTimeFormat(getNumberLocale(), {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale],
  );

  const timeFmt = React.useMemo(
    () => new Intl.DateTimeFormat(getNumberLocale(), { hour: "2-digit", minute: "2-digit" }),
    // getNumberLocale modül kaydından okunur; dil değişince yeniden kurulsun.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale],
  );

  // Excel + Yenile TEK yerde tanımlanır, iki yerde çizilir: masaüstünde
  // başlık satırında, telefonda tarih filtresinin yanında. Kopyalamak
  // yerine element'i paylaşmak ikisinin ayrışmasını imkânsız kılıyor.
  const toolActions = (
    <>
              <ExcelExportButton
                variant="quiet"
                sheets={activeSheets}
                fileNameBase={`${activeFileName}${searchActive ? "-filtreli" : ""}`}
              />

              {/* SUNUM — Excel'in yanında, aynı sessiz hap ailesi. Yalnız
                  P&L sekmesinde: sunumun yapısı bütçe↔gerçekleşen
                  karşılaştırması ve öteki iki sekmede o karşılaştırma yok
                  (biri yalnız plan, öteki yalnız hareket). */}
              {tab === "pnl" && (
                /* İKİ BİÇİM, TEK DÜĞME: menü açılır — Rapor (HTML) ve
                   PowerPoint. Ayrı iki düğme araç çubuğunda bir yer daha
                   yerdi ve ikisi de aynı işi (bu dilimi sunuma çevir)
                   yapıyor; seçilen şey iş değil TAŞIYICI. */
                <PresentationMenu busy={presBusy} onPick={handlePresentation} />
              )}

              {/* Sessiz hap — uygulamanın düğme ailesi. Gradyan, beyaz metin
                  ve hover büyümesi bilinçli olarak söküldü: yenile bir eylem
                  düğmesidir, marka afişi değil. */}
              {/* Yenile'nin üstünde: ne yapacağı ve önbelleğin nasıl
                  davrandığı. Veri Yönetimi'ndeki Güncelle ile AYNI bileşen —
                  kullanıcı her iki sayfada aynı soruyu soruyor, cevap da
                  aynı biçimde gelmeli. */}
              <RichTooltip
                icon={RefreshIcon}
                title={t("fc.refresh.tip.title")}
                lead={t("fc.refresh.tip.what")}
                rows={[
                  {
                    label: t("fc.refresh.tip.periodLabel"),
                    // Ham ISO değil: hemen altındaki seçici hapı yerel
                    // biçim kullanıyor, ikisi çelişmemeli.
                    value: `${tipDateFmt.format(new Date(`${range.from}T00:00:00`))} – ${tipDateFmt.format(new Date(`${range.to}T00:00:00`))}`,
                  },
                  {
                    label: t("fc.refresh.tip.scopeLabel"),
                    value: t("fc.refresh.tip.scope")
                      .replace("{companies}", String(REPORT_COMPANIES.length))
                      .replace("{categories}", String(EXPENSE_CATEGORIES.length)),
                  },
                ]}
                note={t("fc.refresh.tip.cache")}
                width={320}
              >
                <button
                  type="button"
                  onClick={activeRefresh}
                  disabled={activeBusy}
                  // Etiketi `md:` altinda gizleniyor ve RichTooltip erişilebilir
                  // ad ÜRETMEZ (içeriği aria-hidden). Telefonda düğme adsız
                  // kalmasın.
                  aria-label={t("fc.refresh")}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-foreground/[0.12] px-3 md:px-3.5",
                    "text-[0.8125rem] font-medium text-foreground transition-colors",
                    "hover:bg-foreground/[0.05] active:scale-[0.98]",
                    "disabled:cursor-wait disabled:opacity-60",
                  )}
                >
                  {/* Sadece ÇİZGİ rengi temadan gelir; düğme dolgusuz kalır.
                      Metin mürekkep, ikon marka rengi. */}
                  <HugeiconsIcon
                    icon={RefreshIcon}
                    size={16}
                    strokeWidth={1.9}
                    style={{ color: pageAccent.solid }}
                    className={activeBusy ? "animate-spin" : undefined}
                  />
                  <span className="hidden md:inline">{t("fc.refresh")}</span>
                </button>
              </RichTooltip>
    </>
  );

  /* Gerçekleşen sekmesinin dört KPI kartı TEK yerde: masaüstünde
     ızgarada, telefonda çekmecede AYNI elemanlar. */
  const actualTiles = (
    <>
                <StatTile
                  label={t("fc.stat.total")}
                  index={0}
                  icon={DollarCircleIcon}
                  tone={TONE_EXPENSE}
                  hint={t("fc.stat.total.hint")
                    .replace("{companies}", String(REPORT_COMPANIES.length))
                    .replace("{categories}", String(EXPENSE_CATEGORIES.length))}
                  hintNote={t("fc.stat.total.note")}
                  reduceMotion={!!reduceMotion}
                  title={new Intl.NumberFormat(getNumberLocale(), {
                    style: "currency",
                    currency: "USD",
                    maximumFractionDigits: 0,
                  }).format(stats.total)}
                  footer={
                    filteredRows.length ? (
                      <>
                        {t("fc.stat.avgPerRow.label")}{" "}
                        <span className="font-semibold tabular-nums text-foreground/[0.55]">
                          {usdCompact.format(stats.avgPerRow)}
                        </span>
                      </>
                    ) : null
                  }
                >
                  <AnimatedNumber
                    value={stats.total}
                    proportional
                    format={{
                      style: "currency",
                      currency: "USD",
                      notation: "standard",
                      maximumFractionDigits: 0,
                    }}
                  />
                </StatTile>
                <StatTile
                  label={t("fc.stat.rows")}
                  index={1}
                  icon={ReceiptTextIcon}
                  tone={TONE_SEA}
                  hint={t("fc.stat.rows.hint")}
                  reduceMotion={!!reduceMotion}
                  title={formatNumber(filteredRows.length)}
                  footer={
                    stats.accounts ? (
                      <>
                        <span className="font-semibold tabular-nums text-foreground/[0.55]">
                          {formatNumber(stats.accounts)}
                        </span>{" "}
                        {t("fc.stat.accounts.label")}
                      </>
                    ) : null
                  }
                >
                  <AnimatedNumber value={filteredRows.length} preset="count" proportional />
                </StatTile>
                <StatTile
                  label={t("fc.stat.vouchers")}
                  index={2}
                  icon={Invoice02Icon}
                  tone={TONE_CARGO}
                  hint={t("fc.stat.vouchers.hint")}
                  reduceMotion={!!reduceMotion}
                  title={formatNumber(stats.vouchers)}
                  footer={
                    stats.vouchers ? (
                      <>
                        {t("fc.stat.rowsPerVoucher.label")}{" "}
                        <span className="font-semibold tabular-nums text-foreground/[0.55]">
                          {new Intl.NumberFormat(getNumberLocale(), {
                            maximumFractionDigits: 1,
                          }).format(stats.rowsPerVoucher)}
                        </span>
                      </>
                    ) : null
                  }
                >
                  <AnimatedNumber value={stats.vouchers} preset="count" proportional />
                </StatTile>
                <StatTile
                  label={t("fc.stat.companies")}
                  index={3}
                  icon={Building02Icon}
                  tone={TONE_VELOCITY}
                  hint={t("fc.stat.companies.hint").replace("{n}", String(REPORT_COMPANIES.length))}
                  hintNote={t("fc.stat.companies.note")}
                  reduceMotion={!!reduceMotion}
                  title={`${formatNumber(stats.companies)} / ${REPORT_COMPANIES.length}`}
                  // Dürüst paydası olan TEK kart bu: kapsamdaki 25 şirket.
                  // Tutar ve satır sayılarının paydası yok, o kartlar
                  // çubuksuz kalır (ölçeği bilinmeyen bir çubuk yalandır).
                  meter={{
                    fraction: stats.companies / REPORT_COMPANIES.length,
                    label: t("fc.kpi.meter.companies"),
                  }}
                  footer={
                    stats.topCompany
                      ? t("fc.stat.topSpender").replace("{name}", stats.topCompany)
                      : null
                  }
                >
                  <AnimatedNumber value={stats.companies} preset="count" proportional />
                  <span className="ml-1 text-[0.875rem] font-semibold text-foreground/[0.45]">
                    / {REPORT_COMPANIES.length}
                  </span>
                </StatTile>
    </>
  );

  // Başlık ve filtre parçaları tek yerde tanımlanır: Trade panelinde ve tyroEnergy başlığında
  // aynı elemanlar çizilir, iki yerleşim ayrışamaz.
  const tabsEl = <FixedCostsTabs tab={tab} onTabChange={handleTabChange} panelMounted={!!panelEl} />;
  const dateEl = (
    <DateRangePicker
      range={range}
      onChange={setRange}
      // Segment YALNIZ Gerçekleşen'de çizilir (bkz. `dateBasis`).
      basis={tab === "actual" ? dateBasis : undefined}
      onBasisChange={tab === "actual" ? setDateBasis : undefined}
      // İleri tarih YALNIZ Bütçe'de: plan gelecek ayları taşıyor ve
      // tek bir süzülmüş okuma. Gerçekleşen'de gelecek ay fiş
      // üretmez, P&L'de ise bütçesi olup gerçekleşeni olmayan bir
      // ay "tamamen bütçe altında" diye okunurdu.
      allowFuture={tab === "budget" || tab === "planned"}
    />
  );
  const searchEl = (
    <ScopedSearch
      query={query}
      onQueryChange={setQuery}
      scope={scope}
      onScopeChange={setScope}
      columns={scopeColumns}
      inputRef={searchRef}
    />
  );
  const matchEl = (
    <>
      {/* Canlı bölge HEP monte: koşullu monte edilseydi ilk eşleşme
          sayısı hiç okunmazdı — ekran okuyucular yalnızca MEVCUT bir
          bölgenin DEĞİŞİMİNİ duyurur. Görsel giriş içteki span'da. */}
      <span
        aria-live="polite"
        className="whitespace-nowrap text-[0.75rem] tabular-nums text-muted-foreground"
      >
        {searchActive && (
          <motion.span
            initial={reduceMotion ? false : { opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.12 }}
            className="inline-block"
          >
            {t("fc.search.matches")
              .replace(
                "{match}",
                formatNumber(
                  tab === "budget"
                    ? filteredBudgetRows.length
                    : tab === "planned"
                      ? filteredPlannedRows.length
                      : tab === "pnl"
                        ? pnlSummary.centers.length
                        : filteredRows.length,
                ),
              )
              .replace(
                "{total}",
                formatNumber(
                  tab === "budget"
                    ? budgetRows.length
                    : tab === "planned"
                      ? plannedRows.length
                      : tab === "pnl"
                        ? pnlCenterTotal
                        : rows.length,
                ),
              )}
          </motion.span>
        )}
      </span>
    </>
  );
  // Yalnızca sıra bozulduysa görünür: kolonlarla hiç oynamamış kullanıcıya anlamsız gelirdi.
  const resetOrderEl =
    (tab === "actual"
      ? !isDefaultOrder(columns)
      : tab === "budget"
        ? !isDefaultGroupedOrder(BUDGET_TREE_COLUMNS, budgetColumns)
        : tab === "planned"
          ? !isDefaultGroupedOrder(PLANNED_TREE_COLUMNS, plannedColumns)
          : !isDefaultGroupedOrder(PNL_DEFAULT_COLUMNS, pnlColumns)) && (
      <button
        type="button"
        onClick={resetActiveOrder}
        className="h-9 shrink-0 rounded-full px-2.5 text-[0.75rem] font-medium text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground md:px-3"
      >
        {t("fc.col.reset")}
      </button>
    );

  // GİZLİ süzgeç değil: kapsam kolona kilitlenir, değer arama kutusuna yazılır ve kullanıcı
  // ne süzdüğünü okur.
  const openInActual = (costCenter: string) => {
    handleTabChange("actual");
    setScope("costCenter");
    setQuery(costCenter);
  };
  const efcSplit = efc && tab === "pnl" && efcView === "split";
  const efcLedger = efc && tab === "pnl" && efcView === "ledger";
  const stageProgress = tab === "actual" ? progressInfo : pnlActual.progressInfo;
  const stageFrom = tab === "actual" ? range.from : tab === "planned" ? plannedWindow.from : budgetWindow.from;
  const stageTo = tab === "actual" ? range.to : tab === "planned" ? plannedWindow.to : budgetWindow.to;
  // Yeni tasarımda yükleme, sonucun duracağı yerde olur; hata sahnesi ortak kalır (açıklama ve rapor orada).
  const efcLoading = efc && showStage && !initialError;
  const efcLoadingCard = <EfcLoadingCard progress={stageProgress} from={stageFrom} to={stageTo} />;

  const kpiToggleEl = (
    <>
      {/* Gösterge kartlarını aç/kapa — satırın SAĞ UCUNDA, aramanın
          ardında. Yalnız masaüstü: telefonda kartların yerini zaten
          tek satırlık `KpiBar` ve onun çekmecesi tutuyor.
          `ml-auto`: arama kutusu esnese de düğme kenarda kalır. */}
      <button
        type="button"
        onClick={toggleKpi}
        aria-expanded={kpiVisible}
        aria-controls="fc-kpi-cards"
        aria-label={kpiVisible ? t("fc.kpi.toggle.hide") : t("fc.kpi.toggle.show")}
        title={kpiVisible ? t("fc.kpi.toggle.hide") : t("fc.kpi.toggle.show")}
        className={cn(
          // `ml-auto` yalnız TEK kontrol olduğunda gerekir; P&L
          // sekmesinde soldaki "boş merkezler" onu zaten sağa itiyor.
          tab === "pnl" ? "hidden shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 md:inline-flex" : "ml-auto hidden shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 md:inline-flex",
          // Tablet dokunma hedefi: 29px'lik hap kaba işaretçide 36'ya
          // çıkar (LİTERAL medya varyantı — CLAUDE.md kuralı).
          "[@media(pointer:coarse)]:min-h-9",
          "text-[0.71875rem] font-semibold tracking-[0.02em] transition-colors",
          "outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
          kpiVisible
            ? // AÇIK = seçili sekmenin mürekkebi (`accent.solid`,
              // `Segmented`in aktif düğmesindeki renk). Aynı satırda
              // duran iki kontrol "açık" durumunu aynı renkle
              // söylemeli; ikinci bir vurgu rengi icat etmiyoruz.
              "hover:bg-foreground/[0.06]"
            : // Kapalıyken düğme bir DURUM taşır: kullanıcı kartların
              // gizli olduğunu satırda okumalı, yoksa "kartlar
              // nerede" sorusu doğar.
              "bg-foreground/[0.06] text-muted-foreground hover:text-foreground",
        )}
        style={kpiVisible ? { color: pageAccent.solid } : undefined}
      >
        {kpiVisible ? (
          <ChevronUp className="size-3.5 shrink-0" />
        ) : (
          <ChevronDown className="size-3.5 shrink-0" />
        )}
        <span lang={locale}>{t("fc.kpi.toggle")}</span>
      </button>
    </>
  );

  return (
    // `pb-3` YOK: tablo paneli sayfanın dibine YAPIŞIR. Toplam bandı
    // panelin son satırıdır ve altında boşluk bırakmak "bitmedi" hissi
    // veriyordu. iOS'ta ana ekran çubuğu için güvenli alan korunur —
    // cihazda çubuk yoksa `env()` sıfır döner.
    <div
      className={cn(
        "flex h-full min-h-0 flex-col gap-3 pb-[env(safe-area-inset-bottom)]",
        // ⚠️ TELEFONDA SAYFA KAYDIRILIR, liste değil.
        // Kabuk (`DashboardLayout`) her şeyi 100dvh'ye kilitliyor ve
        // sayfalar kendi iç kaydırıcılarını yönetiyor. Masaüstünde doğru:
        // filtre ve KPI sabit kalır, tablo kendi içinde kayar. Telefonda
        // ise aynı model listeyi kalan boşluğa hapsediyor — kısa bir
        // viewport'ta (tarayıcı çubuğu açıkken ~700px) geriye bir satırlık
        // yer kalıyor ve kullanıcı 67 kaydı o pencereden kaydırmaya
        // çalışıyor. `overscroll-contain`: iç kaydırma bitince sayfa
        // arkasındaki kabuk zıplamasın.
        "max-md:overflow-y-auto max-md:overscroll-contain",
        efc && "efc",
      )}
      data-efc-tab={efc ? tab : undefined}
    >
        {/* ── Kimlik + eylemler ve filtreler — tek panel, iki kat ── */}
        {/* `relative z-30`: `.glass` `isolation: isolate` taşır, yani bu panel
            kendi YIĞILMA BAĞLAMIDIR ve içindeki arama listesinin `z-50`si
            yalnızca panelin içinde geçerlidir. KPI kartları ile tablo bu
            panelin DOM'da sonraki kardeşleri olduğu için liste onların
            ALTINDA kalıyordu (ölçüldü: listenin üç noktasında da üstteki
            eleman KPI kartı ya da tablo hücresiydi). Panelin kendisini
            yükseltmek bağlamı bir bütün olarak öne alır. */}
        {efc ? (
          <>
            <EfcHeader
              title={t("fc.title")}
              subline={[
                t("fc.subtitle")
                  .replace("{companies}", String(REPORT_COMPANIES.length))
                  .replace("{categories}", String(EXPENSE_CATEGORIES.length)),
                activeRefetching ? t("fc.refreshing") : activeFetchedAt !== null ? t("fc.updatedAt").replace("{time}", timeFmt.format(activeFetchedAt)) : "",
              ]
                .filter(Boolean)
                .join(" · ")}
              centers={scopedCenters} scopeKey={energy ? "energy" : "scope"}
              view={tab === "pnl" ? efcView : null}
              onView={setEfcView}
              actions={
                <>
                  {tab !== "pnl" && resetOrderEl}
                  {toolActions}
                </>
              }
            />
            <EfcTools
              tabs={tabsEl}
              date={dateEl}
              search={efcSplit ? null : searchEl}
              match={matchEl}
              emptyShown={tab === "pnl" ? showEmptyCenters : null}
              onEmptyShown={setShowEmptyCenters}
            />
            {efcLoading ? (
              efcLoadingCard
            ) : tab === "pnl" ? (
              efcLedger && <EfcLedgerTop summary={pnlSummary} win={budgetWindow} />
            ) : tab === "actual" ? (
              <EfcActualTop stats={stats} rows={filteredRows} companyTotal={REPORT_COMPANIES.length} />
            ) : (
              <EfcBudgetTop
                planned={tab === "planned"}
                stats={tab === "planned" ? plannedStats : budgetStats}
                rowCount={(tab === "planned" ? plannedTree : budgetTree).rowCount}
                centerTotal={centerTotal}
              />
            )}
          </>
        ) : (
          <GlassPanel tone="default" className="glass-2xl relative z-30 shrink-0">
            {/* Başlık satırı telefonda HİÇ çizilmez: uygulama header'ı zaten
                "Sabit Giderler" yazıyor ve aynı adı iki kez basmak ~58px'i
                hiçbir şey söylemeden yiyordu. Eylemler aşağıda, tarihin
                yanında. */}
            <div className="hidden flex-wrap items-start gap-3 px-4 pb-2.5 pt-3 md:flex">
              <div className="mr-auto min-w-0">
                <h1 className="text-[0.9375rem] font-semibold leading-tight tracking-tight">
                  {t("fc.title")}
                </h1>
                {/* Alt başlık dar ekranda düşer: kapsamı anlatan bir cümle, her
                    açılışta yer kaplamayı hak etmiyor. */}
                <p className="mt-0.5 hidden text-[0.75rem] leading-tight text-muted-foreground md:block">
                  {t("fc.subtitle")
                    .replace("{companies}", String(REPORT_COMPANIES.length))
                    .replace("{categories}", String(EXPENSE_CATEGORIES.length))}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                {activeFetchedAt !== null && (
                  <span className="hidden text-[0.6875rem] tabular-nums text-muted-foreground md:block">
                    {t("fc.updatedAt").replace("{time}", timeFmt.format(activeFetchedAt))}
                  </span>
                )}

                {resetOrderEl}

                {toolActions}
              </div>
            </div>

            {/* ⚠️ Kabuğun kırılımı `md:` (768), `sm:` (640) DEĞİL: JS tarafı
                `useIsMobile()` ile 768'de kart listesine geçiyor
                (`use-mobile.js`). İkisi ayrıyken 640–767 bandı melez
                kalıyordu — masaüstü filtre barı, altında mobil kartlar.

                Filtre katı: sekme · tarih · araçlar · arama — hepsi TEK satırda.
                Sekme kendi katındayken panelden bir satır yiyordu ve o satırda
                yapayalnız duruyordu. */}
            {/* KAPSAM ŞERİDİ — yalnızca maliyet merkezi bazında kısıtlı
                kullanıcıda çizilir.
                Rakamların neden küçük olduğunu SÖYLEMEK zorunda: bu sayfa
                PBI'ın FİŞ HAREKETLERİ raporunun aynısı olmakla övünüyor ve
                kısıtlı bir kullanıcı, söylenmezse kendi ekranındaki toplamın
                şirketin toplamı olduğunu sanar — sonra iki kişi aynı dönemi
                iki farklı sayıyla konuşur. Aynı gerekçe kapsamın zaten
                yazıldığı yerlerde de var (KPI paydası, "tüm segmentler"
                altyazısı).
                Filtre satırının ÜSTÜNDE: bir filtre DEĞİL, seçilemez. */}
            {scopedCenters && (
              <div className="flex items-start gap-2 border-t border-foreground/[0.06] bg-foreground/[0.03] px-3 py-2">
                <HugeiconsIcon
                  icon={SquareLock02Icon}
                  className="mt-px size-3.5 shrink-0 text-muted-foreground"
                  strokeWidth={1.8}
                />
                <p className="text-[0.75rem] leading-relaxed text-muted-foreground">
                  <span className="font-medium text-foreground/80">
                    {t(access.section ? "access.fixedCosts.energy.title" : "access.fixedCosts.scope.title")}
                  </span>{" "}
                  {t(access.section ? "access.fixedCosts.energy.body" : "access.fixedCosts.scope.body").replace(
                    "{centers}",
                    scopedCenters.join(" · "),
                  )}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 border-t border-foreground/[0.06] px-3 py-2.5">
              {tabsEl}

              {dateEl}

              {/* Telefonda tarihin SAĞINDAKİ boşluğa: o satır zaten yarı boş
                  duruyordu ve üstteki başlık satırı bu iki düğme için tek
                  başına bir satır harcıyordu. */}
              <div className="ml-auto flex shrink-0 items-center gap-1 md:hidden">
                {toolActions}
              </div>

              {searchEl}

              {matchEl}

              {/* BOŞ MERKEZLER — yalnız Bütçe vs Gerçekleşen sekmesinde.
                  Öteki iki sekmede karşılığı yok: Bütçe zaten planı olan
                  merkezleri listeliyor, Gerçekleşen ise hareket tablosu.
                  `ml-auto` BURADA: satırın sağ ucundaki iki kontrolün ilki
                  bu, KPI düğmesi onun ardında. */}
              {tab === "pnl" && (
                <label
                  title={t("fc.pnl.showEmpty.hint")}
                  className={cn(
                    "ml-auto hidden shrink-0 cursor-pointer select-none items-center gap-1.5 rounded-full px-2.5 py-1.5 md:inline-flex",
                    "text-[0.71875rem] font-semibold tracking-[0.02em] transition-colors",
                    showEmptyCenters
                      ? "hover:bg-foreground/[0.06]"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                  style={showEmptyCenters ? { color: pageAccent.solid } : undefined}
                >
                  <input
                    type="checkbox"
                    checked={showEmptyCenters}
                    onChange={(e) => setShowEmptyCenters(e.target.checked)}
                    className="size-3.5 shrink-0 cursor-pointer accent-[var(--brand-via)]"
                  />
                  <span lang={locale}>{t("fc.pnl.showEmpty")}</span>
                </label>
              )}

              {kpiToggleEl}
            </div>
          </GlassPanel>
        )}

        <AnimatePresence mode="wait" initial={false}>
          {showStage ? (
            <motion.div
              key={`stage-${tab}`}
              className="efc-stage flex min-h-0 flex-1 flex-col gap-3"
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.22 }}
            >
              {efcLoading ? (
                <EfcSkeleton />
              ) : (
                <LoadingStage
                  progress={stageProgress}
                  from={stageFrom}
                  to={stageTo}
                  error={initialError ? activeInitialError : null}
                  onRetry={activeRefresh}
                />
              )}
            </motion.div>
          ) : (
            <motion.div
              key={`content-${tab}`}
              ref={setPanelEl}
              role="tabpanel"
              id={`fc-panel-${tab}`}
              aria-labelledby={`fc-tab-${tab}`}
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              // Tazeleme sürerken satırlar SOLDURULMAZ: veri arkada (açılışta ve
              // saatte bir) 30-40 sn çekiliyor ve tablo o süre boyunca silik
              // okunuyordu. Tazelendiğini başlıktaki "Yenileniyor…" ve dönen
              // Yenile düğmesi söyler.
              aria-busy={activeRefetching}
              className="flex min-h-0 flex-1 flex-col gap-3"
            >
              {/* Yeni tasarımda üç sekmenin gövdesi de ilk sekmedeki defterin dilinde. */}
              {efc && tab !== "pnl" ? (
                <EfcTabLedger tab={tab} budgetTree={budgetTree} plannedTree={plannedTree} actualRows={filteredRows} error={(tab === "budget" ? budget.error : tab === "planned" ? planned.error : refetchError ? error : null) ?? null} onRetry={activeRefresh} searchActive={searchActive} />
              ) : tab === "budget" ? (
                <BudgetTab
                  kpiVisible={kpiVisible && !efc}
                  columns={budgetColumns}
                  onReorder={handleBudgetReorder}
                  tree={budgetTree}
                  stats={budgetStats}
                  centerTotal={centerTotal}
                  window={budgetWindow}
                  highlight={highlightTokens}
                  reduceMotion={!!reduceMotion}
                  error={budget.error}
                  onRetry={budget.refresh}
                  searchQuery={searchActive ? deferredQuery.trim() : ""}
                  onClearSearch={() => (setQuery(""), searchRef.current?.focus())}
                  onPickLastMonth={() => setRange(lastMonthRange())}
                  // Sağ tık → "Bu değere göre filtrele" (sekme değişmez).
                  onFilterByValue={(field, value) => (setScope(field as SearchScope), setQuery(value))}
                />
              ) : tab === "planned" ? (
                /* Bütçe sekmesiyle AYNI bileşen: aynı tablo, aynı ağaç,
                   aynı KPI'lar. Farklı olan yalnız kaynak — bkz.
                   `plannedCosts.ts`. */
                <BudgetTab
                  variant="planned"
                  kpiVisible={kpiVisible && !efc}
                  columns={plannedColumns}
                  onReorder={handlePlannedReorder}
                  tree={plannedTree}
                  stats={plannedStats}
                  centerTotal={centerTotal}
                  window={plannedWindow}
                  highlight={highlightTokens}
                  reduceMotion={!!reduceMotion}
                  error={planned.error}
                  onRetry={planned.refresh}
                  searchQuery={searchActive ? deferredQuery.trim() : ""}
                  onClearSearch={() => (setQuery(""), searchRef.current?.focus())}
                  onPickLastMonth={() => setRange(lastMonthRange())}
                  onFilterByValue={(field, value) => (setScope(field as SearchScope), setQuery(value))}
                />
              ) : tab === "pnl" && efc ? (
                <EfcPnl
                  view={efcView}
                  summary={pnlSummary}
                  win={budgetWindow}
                  error={budget.error ?? pnlActual.error}
                  onRetry={activeRefresh}
                  searchActive={searchActive}
                  overspentOnly={overspentOnly}
                  onClearOverspentOnly={clearOverspentOnly}
                  onOpenInActual={openInActual}
                  search={<div className="efc-search">{searchEl}</div>}
                />
              ) : tab === "pnl" ? (
                <PnlTab
                  kpiVisible={kpiVisible}
                  columns={pnlColumns}
                  onReorder={handlePnlReorder}
                  summary={pnlSummary}
                  window={budgetWindow}
                  reduceMotion={!!reduceMotion}
                  error={budget.error ?? pnlActual.error}
                  onRetry={activeRefresh}
                  searchActive={searchActive}
                  overspentOnly={overspentOnly}
                  onClearOverspentOnly={clearOverspentOnly}
                  onOpenInActual={openInActual}
                  // Sağ tık → "Bu değere göre filtrele". Sekme DEĞİŞMEZ:
                  // kullanıcı bu sekmede süzmek istiyor, kapsam da bu
                  // sekmenin kolonları arasında (merkez · kategori).
                  onFilterByValue={(field, value) => (setScope(field as SearchScope), setQuery(value))}
                />
              ) : (
                <>
              {/* ── Özet — arama dilimiyle birlikte yeniden hesaplanır ── */}
              {/* Telefonda dört kart yerine tek çubuk; manşet TOPLAM TUTAR.
                  Kartların kendisi çekmecede, tek sütunda ve tam etiketle. */}
              <KpiBar
                label={t("fc.stat.total")}
                value={new Intl.NumberFormat(getNumberLocale(), {
                  style: "currency",
                  currency: "USD",
                  maximumFractionDigits: 0,
                }).format(stats.total)}
                moreCount={3}
              >
                {actualTiles}
              </KpiBar>

              {kpiVisible && !efc && <KpiGrid>{actualTiles}</KpiGrid>}

              {/* ── Tablo ── */}
              <GlassPanel
                tone="default"
                // `max-md:overflow-visible`: sticky toplam şeridi için — bkz. PnlTab.
                className="fc-surface @container/actual glass-2xl flex min-h-0 flex-1 flex-col overflow-hidden rounded-b-none max-md:flex-none max-md:overflow-visible"
              >
                <StatusStrip
                  isRefetching={isRefetching}
                  progressRatio={progressInfo.ratio}
                  error={refetchError ? error : null}
                  onRetry={refresh}
                  rowCount={rows.length}
                  scannedVouchers={scannedVouchers}
                  basisNote={dateBasis === "created" ? t("fc.date.basis.active") : undefined}
                />
                <FixedCostsTable
                  rows={sortedRows}
                  totalRowCount={rows.length}
                  columns={columns}
                  onReorder={handleReorder}
                  sort={sort}
                  onSortChange={setSort}
                  highlight={highlightTokens}
                  highlightField={scope === SCOPE_ALL ? null : (scope as FixedCostField)}
                  searchQuery={searchActive ? deferredQuery.trim() : ""}
                  onClearSearch={() => (setQuery(""), searchRef.current?.focus())}
                  onFilterByValue={(field, value) => {
                    // Kapsam O KOLONA kilitlenir, değer sorgu olur: aynı
                    // metin başka kolonlarda da geçebiliyor ve "bu değere
                    // göre" demek "bu kolondaki bu değer" demektir.
                    setScope(field);
                    setQuery(value);
                  }}
                  onPickLastMonth={() => setRange(lastMonthRange())}
                  emptyText={t("fc.empty")}
                />
              </GlassPanel>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
    </div>
  );
}

/* ─────────── Yükleme sahnesinin görünme süresi ─────────── */

/**
 * Sahne, fetch bitince HEMEN kalkmaz: yay %100'e süzülsün ve o an gözle
 * görülsün diye kısa bir tutma payı, ardından da toplamda en az
 * STAGE_MIN_VISIBLE_MS görünmüş olma şartı vardır — tek dilimlik hızlı bir
 * yükleme "flaş" gibi yanıp sönmesin.
 */
function useStagePresence(isLoading: boolean): boolean {
  const [visible, setVisible] = React.useState(isLoading);
  // 0 = "henüz gösterilmedi"; gerçek damga efekt içinde vurulur (render
  // sırasında Date.now() saf-fonksiyon kuralını bozar).
  const shownAtRef = React.useRef(0);

  React.useEffect(() => {
    if (isLoading) {
      shownAtRef.current = Date.now();
      setVisible(true);
      return;
    }
    if (!visible) return;
    const elapsed = Date.now() - shownAtRef.current;
    const wait = Math.max(0, STAGE_MIN_VISIBLE_MS - elapsed) + STAGE_EXIT_HOLD_MS;
    const id = setTimeout(() => setVisible(false), wait);
    return () => clearTimeout(id);
  }, [isLoading, visible]);

  // `|| isLoading`: visible bir efektte set edilir ve isLoading'in true'ya
  // döndüğü COMMIT'te henüz false'tur — o tek kare, sıfırlanmış KPI'lar ve
  // "dönem boş" tablosu olarak boyanabiliyordu; Retry yolunda ise sahneye
  // tek commit'lik bir çıkış-iptal titremesi yaşatıyordu (review yakaladı).
  return visible || isLoading;
}

/* ─────────── Tarih filtresi ─────────── */

function lastMonthRange(): { from: string; to: string } {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const last = new Date(now.getFullYear(), now.getMonth(), 0);
  return clampRange(toIsoDate(first), toIsoDate(last));
}

/* ─────────── Küçük parçalar ─────────── */

/**
 * Tablonun durum şeridi. Sol taraf DÖNEMİN gerçeğini söyler (süzgeçsiz satır
 * ve taranan fiş sayısı — dilimin gerçeği eşleşme çipi ile tfoot'tadır);
 * sağ taraf yalnızca yenileme sürerken konuşur. Yenileme hatası eldeki
 * satırların üstüne şerit olarak biner, sayfayı boşaltmaz.
 */
function StatusStrip({
  isRefetching,
  progressRatio,
  error,
  onRetry,
  rowCount,
  scannedVouchers,
  basisNote,
}: {
  isRefetching: boolean;
  progressRatio: number;
  error: string | null;
  onRetry: () => void;
  rowCount: number;
  scannedVouchers: number;
  /** Yalnız varsayılan dışı temelde dolu — "Oluşturulma tarihine göre". */
  basisNote?: string;
}) {
  const { t } = useLocale();
  const accent = useBrandAccent();

  if (error) {
    return (
      <div className="flex items-center gap-2 border-b border-foreground/[0.06] px-3.5 py-2 text-[0.75rem] text-destructive">
        <HugeiconsIcon icon={Alert02Icon} size={15} strokeWidth={2} className="shrink-0" />
        <span className="min-w-0 break-words">
          {t("fc.error")} {error}
        </span>
        <button
          type="button"
          onClick={onRetry}
          className="ml-auto h-7 shrink-0 rounded-full border border-destructive/30 px-3 text-[0.75rem] font-medium transition-colors hover:bg-destructive/10"
        >
          {t("fc.retry")}
        </button>
      </div>
    );
  }

  return (
    <div className="relative border-b border-foreground/[0.06]">
      <div className="flex items-center gap-2 px-3.5 py-2 text-[0.75rem] text-muted-foreground">
        <span className="min-w-0 truncate">
          {t("fc.loaded")
            .replace("{count}", formatNumber(rowCount))
            .replace("{scanned}", formatNumber(scannedVouchers))}
          {/* VARSAYILAN DIŞI temel burada YAZILIR. Yazmasak rakamlar fatura
              tarihine göre sanılırdı ve bu şerit sayıların yanındaki tek
              nitelemedir — hapın segmenti telefonda hiç görünmüyor. */}
          {basisNote && <span className="text-foreground/[0.55]"> · {basisNote}</span>}
        </span>
        {isRefetching && (
          <span className="ml-auto flex shrink-0 items-center gap-1.5 tabular-nums">
            {t("fc.refreshing")}
            <NumberFlow
              value={Math.min(1, Math.max(0, progressRatio))}
              locales={getNumberLocale()}
              format={{ style: "percent", maximumFractionDigits: 0 }}
            />
          </span>
        )}
      </div>
      {/* Görünmez 1px'lik eski çubuğun yerine: şeridin alt kenarına gömülü,
          determinate 2px kıl çizgi. Dolgu düz accent — gradyan yok. */}
      {isRefetching && (
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[0.125rem] bg-foreground/[0.06]">
          <div
            className="h-full transition-[width] duration-300"
            style={{
              width: `${Math.max(2, Math.round(progressRatio * 100))}%`,
              background: accent.solid,
            }}
          />
        </div>
      )}
    </div>
  );
}
