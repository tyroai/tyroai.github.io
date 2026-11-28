/**
 * Sabit Giderler — PLANLANAN gider veri katmanı.
 *
 * `budgetCosts.ts`'in kardeşidir ve onun deseninin BİREBİR aynısını izler:
 * aynı kapsam listeleri, aynı ay penceresi, aynı satır tipi. Sebebi tek:
 * Planlanan sekmesi Bütçe sekmesinin AYNI tablosunu, AYNI ağacını ve AYNI
 * KPI'larını kullanıyor. Satır tipi ayrışsaydı ya tablo çatallanırdı ya da
 * iki sekme aynı rakamı farklı biçimde gösterirdi.
 *
 * Kaynak: `mserp_tryaifixedcostprojectentities` (F&O:
 * `TRYAIFixedCostProjectEntity`), operations-tyro ortamı.
 *
 * ─── ÖLÇÜLDÜ (2026-09-01, canlı) ─────────────────────────────────────────
 * Entity SAĞLAM: satır başına kendi `mserp_tryrecid`'i var, 200 satırlık
 * okumada kimlikler tekil (Dataverse'ün bazı özel projeksiyonlarında
 * görülen "tek satırı tekrarlama" arızası burada YOK).
 *
 * ⚠️ Bugün içinde 5 SATIR var ve HEPSİNİN `mserp_description` alanı
 * "deneme". Yani tablo henüz TEST verisi taşıyor. Kapsam uyumu yine de
 * tam: 5 maliyet merkezinin 5'i de `REPORT_COST_CENTERS` içinde, 4
 * kategorinin 4'ü de `EXPENSE_CATEGORIES` ile birebir aynı yazımda,
 * şirket 5/5 `dtrk` (bütçe tarafı da 444/444 `dtrk`).
 *
 * ⚠️ TARİHLER YALNIZ TEMMUZ: 2026-07-01 (4 satır) ve 2027-07-01 (1 satır).
 * Bu hâliyle Ağustos seçen bir kullanıcı BOŞ tablo görür — eksik bir şey
 * değil, veride gerçekten o ay yok. Veri aylara yayıldığında sekme
 * kendiliğinden dolar; bu katmanda değişiklik gerekmez.
 *
 * ─── ⚠️ ALAN ADI TUZAĞI (bütçedekiyle AYNI) ──────────────────────────────
 * `mserp_annualbudgetamount` adı "annual" der ama satırın taşıdığı tutar O
 * DÖNEMİN tutarıdır. TS adı bunu tip düzeyinde düzeltir:
 * `monthlyBudgetUsd`.
 *
 * ─── YILLIK TUTAR TÜRETİLİR, OKUNMAZ ─────────────────────────────────────
 * Bütçe entity'si yıllık toplamı ayrı bir alanda taşıyor
 * (`mserp_tryannualbudgetplanning_annualbudgetamount`, planın her aylık
 * satırında tekrar eden). Bu entity'de öyle bir alan YOK.
 *
 * Bu yüzden yıllık tutar (maliyet merkezi × kategori × mali yıl) bazında
 * TOPLANARAK türetilir — ve türetme, kullanıcının seçtiği pencerede değil
 * MALİ YILIN TAMAMINDA yapılır. Pencere üzerinden toplasaydık "yıllık"
 * kolonu seçili aralığın toplamını gösterir, yani kendi adını yalanlardı.
 * Bunun bedeli, pencereyi kapsayan mali yıl(lar)ın tamamının çekilmesi;
 * ölçülen hacimde (bütçe tarafı bile 444 satır) bu ihmal edilebilir.
 *
 * Türetilen değer satırın kendisine yazılır, tıpkı bütçedeki gibi tekrar
 * ederek — böylece `sumAnnualBudget()` (tekilleştirip toplayan) ve onu
 * kullanan bütün ağaç/KPI kodu hiç değişmeden çalışır.
 */
import { getDataverseClient } from "@/freight/lib/dataverse";
import { CATEGORY_SET, COMPANY_CODES_UPPER } from "@/freight/lib/definitions/definitionsState";
import type { DataverseClient } from "@/freight/lib/dataverse/client";
import {
  REPORT_COMPANIES,
  REPORT_COST_CENTERS,
  futureMaxIso,
  inFilter,
  loadCompanyNames,
} from "@/freight/lib/dataverse/fixedCosts";
import { isRetiredCostCenter } from "@/freight/lib/dataverse/costCenters";
import { EXPENSE_CATEGORIES } from "@/freight/data/expenseAccounts";
import {
  budgetMonthWindow,
  normKey,
  type BudgetCostRow,
  type BudgetWindow,
} from "@/freight/lib/dataverse/budgetCosts";

const PLANNED_SET = "mserp_tryaifixedcostprojectentities";

/* Tanımlar yüklenince yerinde dolan kümeler (modül yüklenirken türetilmez; o an boşturlar). */
const COMPANY_SET_UPPER = COMPANY_CODES_UPPER;

/** Planlanan satırlar bütçeyle AYNI tipi kullanır — bkz. dosya başlığı. */
export type PlannedCostRow = BudgetCostRow & {
  /** `mserp_description` — satırın kendi açıklaması; boş olabilir. */
  description: string;
  /**
   * Satırın KENDİ tarihi (`mserp_fiscalperioddate`, `YYYY-MM-DD`).
   *
   * `monthKey` yalnız ayı taşıyor ve detay satırında "Ağu 26" yazmak,
   * aynı ayda birden fazla plan kaydı olduğunda hangisinin hangisi
   * olduğunu söylemiyordu. Yaprak KAYIT düzeyinde olduğu için gün de
   * gösterilebilir.
   */
  dateIso: string;
};

export interface PlannedCostsResult {
  rows: PlannedCostRow[];
  fetchedAt: number;
}

export { budgetMonthWindow as plannedMonthWindow };
export type { BudgetWindow as PlannedWindow };

/**
 * ⚠️ `mserp_dataareaid` BİLEREK YOK — bütçedekiyle aynı gerekçe: o alan bir
 * lookup (`cdm_company`) ve okuma istemcimiz her istekte FormattedValue
 * annotation'ı istediği için `prvReadcdm_company` yetkisi olmayan bir
 * kullanıcıda TÜM sorgu 403 ile düşer. `mserp_trydataareaid` aynı kodu düz
 * metin taşıyor (ölçüldü: 5/5 satır dolu).
 */
const PLANNED_SELECT = [
  "mserp_trydataareaid",
  "mserp_costcenter",
  "mserp_ledgercategory",
  "mserp_fiscalperioddate",
  "mserp_annualbudgetamount",
  /* Planı giren kişinin serbest notu — "Deniz Öztürk… – Liman Yatırımı".
     Satır BAŞINA yazılıyor, yani ağacın ay yaprağıyla 1:1. Bütçe
     entity'sinde karşılığı YOK (orada not yıllık plan satırında ve 12 ayın
     hepsi aynı metni taşırdı), bu yüzden kolon yalnız bu sekmede çizilir. */
  "mserp_description",
].join(",");

/** `2026-07-01T00:00:00Z` → `2026-07`. UTC parçalarından: damga
 *  midnight-UTC ve yerel `getMonth()` negatif ofsette bir gün geri sarar. */
function monthKeyOf(stamp: string): string {
  const t = Date.parse(stamp);
  if (Number.isNaN(t)) return "";
  const d = new Date(t);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** "2026-07" → "2026-2027". Mali yıl Temmuz'da başlar (bütçe tarafının
 *  `fiscalPeriod` etiketiyle aynı biçim). */
function fiscalPeriodOf(monthKey: string): string {
  const y = Number(monthKey.slice(0, 4));
  const m = Number(monthKey.slice(5, 7));
  if (!y || !m) return "";
  const start = m >= 7 ? y : y - 1;
  return `${start}-${start + 1}`;
}

/** Pencereyi KAPSAYAN mali yıl(lar)ın ilk ve son ayı — yıllık toplamı
 *  doğru türetebilmek için sorgu bu aralığa genişletilir. */
function fiscalSpan(win: BudgetWindow): { from: string; to: string } {
  const firstFy = fiscalPeriodOf(win.firstMonthStart.slice(0, 7));
  const lastFy = fiscalPeriodOf(win.lastMonthStart.slice(0, 7));
  const startYear = Number(firstFy.split("-")[0]);
  const endYear = Number(lastFy.split("-")[1]);
  return { from: `${startYear}-07-01`, to: `${endYear}-06-01` };
}

const warnedOnce = new Set<string>();
function warnOnce(msg: string): void {
  if (warnedOnce.has(msg)) return;
  warnedOnce.add(msg);
  console.warn(`[plannedCosts] ${msg}`);
}

interface RawPlannedRow {
  mserp_trydataareaid?: string | null;
  mserp_costcenter?: string | null;
  mserp_ledgercategory?: string | null;
  mserp_fiscalperioddate?: string | null;
  mserp_annualbudgetamount?: number | null;
  mserp_description?: string | null;
}

/** `In()` yerine `or` zinciri — süzgeç reddedilirse kullanılır. */
function fallbackFilter(from: string, to: string): string {
  const companies = REPORT_COMPANIES.map((c) => `mserp_trydataareaid eq '${c}'`).join(" or ");
  const categories = EXPENSE_CATEGORIES.map(
    (c) => `mserp_ledgercategory eq '${c.replace(/'/g, "''")}'`,
  ).join(" or ");
  return [
    `mserp_fiscalperioddate ge ${from}T00:00:00Z`,
    `mserp_fiscalperioddate le ${to}T00:00:00Z`,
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
    return await client.listAll<RawPlannedRow>(PLANNED_SET, {
      $select: PLANNED_SELECT,
      $filter: primary,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    warnOnce(`In() süzgeci reddedildi, or-zincirine düşülüyor: ${msg}`);
    return client.listAll<RawPlannedRow>(PLANNED_SET, {
      $select: PLANNED_SELECT,
      $filter: fallback,
    });
  }
}

export async function fetchPlannedCosts(
  rawFrom: string,
  rawTo: string,
  client: DataverseClient = getDataverseClient(),
): Promise<PlannedCostsResult> {
  /* ⚠️ **PENCERE BUGÜNDE KESİLMEZ — ÖLÇÜLMÜŞ HATA** (2026-09-11, sahada
     bildirildi: "eylül tarihine girilen forecast ekime de yansıyor").
     `budgetMonthWindow` üçüncü argüman verilmezse `clampRange`in
     VARSAYILAN üst sınırını (BUGÜN) kullanıyordu; plan gelecek ayları
     taşıdığı için Ekim istenen her çağrı sessizce EYLÜL'e kırpılıyor ve
     sunumun öngörü bölümü sonraki ayın başlığı altında İÇİNDE BULUNULAN
     ayın planını gösteriyordu. Kancalar (`usePlannedCosts`,
     `useBudgetCosts`) pencereyi zaten `futureMaxIso()` ile kuruyordu;
     hata, fetch'in o pencereyi ikinci kez ve DAHA DAR kurmasıydı — aynı
     argüman iki yerde hesaplanınca biri ötekini sessizce eziyor. */
  const win = budgetMonthWindow(rawFrom, rawTo, futureMaxIso());
  // Sorgu MALİ YILIN TAMAMINI çeker (yıllık türetimi için); pencere
  // süzgeci aşağıda, satırlar kurulduktan sonra uygulanır.
  const span = fiscalSpan(win);

  const filter = [
    `mserp_fiscalperioddate ge ${span.from}T00:00:00Z`,
    `mserp_fiscalperioddate le ${span.to}T00:00:00Z`,
    inFilter("mserp_trydataareaid", REPORT_COMPANIES as readonly string[]),
    inFilter("mserp_ledgercategory", EXPENSE_CATEGORIES as readonly string[]),
  ].join(" and ");

  const [res, companyNames] = await Promise.all([
    listWithFilterFallback(client, filter, fallbackFilter(span.from, span.to)),
    // Şirket adı kozmetiktir: çözülemezse kod gösterilir, rapor durmaz.
    loadCompanyNames(client).catch(() => new Map<string, string>()),
  ]);

  /* 1. Geçerli satırları kur (henüz yıllık tutar yok). */
  interface Staged extends Omit<PlannedCostRow, "annualBudgetUsd"> {
    planKey: string;
  }
  const staged: Staged[] = [];
  for (const r of res.value) {
    const costCenter = normKey(r.mserp_costcenter ?? "");
    // Gerçekleşen ve bütçe taraflarının süzgecinin BİREBİR aynısı.
    if (!REPORT_COST_CENTERS.has(costCenter)) continue;

    const category = normKey(r.mserp_ledgercategory ?? "");
    if (!CATEGORY_SET.has(category)) continue;

    // ⚠️ BÜYÜK harfe: planlananda "dtrk", gerçekleşende "DTRK".
    const companyCode = (r.mserp_trydataareaid ?? "").trim().toUpperCase();
    if (companyCode && !COMPANY_SET_UPPER.has(companyCode)) continue;

    const monthKey = monthKeyOf(r.mserp_fiscalperioddate ?? "");
    if (!monthKey) continue;
    // Emekli eski ad — gerçekleşen tarafın kuralının aynısı (`costCenters.ts`).
    if (isRetiredCostCenter(costCenter, monthKey)) continue;

    const fiscalPeriod = fiscalPeriodOf(monthKey);
    staged.push({
      companyCode,
      companyName: companyNames.get(companyCode) || companyCode,
      costCenter,
      category,
      monthKey,
      fiscalPeriod,
      monthlyBudgetUsd: Number(r.mserp_annualbudgetamount ?? 0) || 0,
      description: (r.mserp_description ?? "").trim(),
      dateIso: (r.mserp_fiscalperioddate ?? "").slice(0, 10),
      planKey: `${costCenter}|${category}|${fiscalPeriod}`,
    });
  }

  /* 2. Yıllık tutar: plan başına, MALİ YILIN TAMAMI üzerinden. */
  const annualByPlan = new Map<string, number>();
  for (const s of staged) {
    annualByPlan.set(s.planKey, (annualByPlan.get(s.planKey) ?? 0) + s.monthlyBudgetUsd);
  }

  /* 3. Pencereye kırp ve yıllık tutarı satıra yaz (bütçedeki gibi tekrar
        ederek — `sumAnnualBudget` tekilleştiriyor). */
  const fromKey = win.firstMonthStart.slice(0, 7);
  const toKey = win.lastMonthStart.slice(0, 7);
  const rows: PlannedCostRow[] = [];
  for (const s of staged) {
    if (s.monthKey < fromKey || s.monthKey > toKey) continue;
    const { planKey, ...rest } = s;
    rows.push({ ...rest, annualBudgetUsd: annualByPlan.get(planKey) ?? 0 });
  }

  return { rows, fetchedAt: Date.now() };
}
