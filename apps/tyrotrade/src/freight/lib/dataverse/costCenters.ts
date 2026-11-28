import { COST_CENTER_LIST, ENERGY_CENTERS, ENERGY_COMPANIES, RETIRED_FROM } from "@/freight/lib/definitions/definitionsState";

/**
 * Raporun kapsadığı maliyet merkezleri (D02_MALIYETMERKEZI, ERP'deki ham adlarıyla). Liste kodda
 * değil, TYRO'daki `tyro_TradeCostCenter` tablosunda (bkz. `lib/definitions/`); girişte yüklenir ve
 * bu dizi yerinde doldurulur. Kapsam kararlarının tarihçesi (EASTAFRICA, eski adlar, OTHER/KONV):
 * `docs/features/sabit-giderler.md`.
 *
 * `fixedCosts.ts`ten AYRI dosya: listeyi isteyen yer (profildeki "1 / 36 merkez") Sabit Giderler'in
 * veri katmanını indirmek zorunda kalmasın.
 */
export const REPORT_COST_CENTER_LIST: readonly string[] = COST_CENTER_LIST;

/**
 * Raporun kapsadığı bir maliyet merkezinin adı — ERP'de yazıldığı gibi. Liste tablodan geldiği için
 * derleme anında daraltılamaz; yetki tablosundaki bilinmeyen ad okunurken düşer (`securityTable.ts`).
 */
export type CostCenter = string;

/** Emekli eski adlar: bu günden (dahil) itibaren tarihli satır rapora girmez. Tablodan dolar. */
export const RETIRED_COST_CENTERS: Readonly<Record<string, string>> = RETIRED_FROM;

/** Bu satır, adı emekliye ayrıldıktan SONRA mı tarihli? `date` "YYYY-AA-GG…"
 *  ya da ay anahtarı "YYYY-AA" olabilir (ay, ayın 1'i sayılır). */
export function isRetiredCostCenter(costCenter: string, date: string): boolean {
  const from = RETIRED_COST_CENTERS[costCenter];
  if (!from || !date) return false;
  const day = date.length === 7 ? `${date}-01` : date.slice(0, 10);
  return day >= from;
}

export type Section = "trade" | "energy";

/**
 * Satır tyroEnergy'nin mi? tyroEnergy'nin şirketinin (Tanımlar › Şirketler › "tyroEnergy bölümünde",
 * TUSA) raporlanan her satırı ve Energy merkezinin (Tanımlar › Merkezler, Venezuela'nın Energy
 * merkezleri ve TUSA'nın kendi merkezleri) her satırı. Öteki her satır tyroTrade'in.
 *
 * Aynı merkez iki bölümde olabilir: TUSA'nın HQ - SHARED COSTS satırı tyroEnergy'de, öteki
 * şirketlerinki Trade'de. Ayrım bu yüzden merkezle değil satırla yapılır; Sabit Giderler, uyarılar
 * ve posta aynı kuralı burada okur. `costCenter` ham ad, `companyCode` herhangi bir harf boyunda.
 */
export function sectionOf(companyCode: string, costCenter: string): Section {
  return ENERGY_COMPANIES.has(companyCode.toUpperCase()) || ENERGY_CENTERS.has(costCenter) ? "energy" : "trade";
}

/** Satırların bir bölüme ait olanları (fiş, bütçe, plan satırı). */
export function rowsOfSection<T extends { companyCode: string; costCenter: string }>(
  rows: readonly T[],
  section: Section,
): T[] {
  return rows.filter((r) => sectionOf(r.companyCode, r.costCenter) === section);
}
