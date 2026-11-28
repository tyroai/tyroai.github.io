import { CENTER_LABEL_PAIRS, definitionsVersion } from "@/freight/lib/definitions/definitionsState";

/**
 * Maliyet merkezlerinin EKRAN ADLARI: eski ERP adı → yeni ad (`tyro_TradeCostCenter.tyro_Canonical`).
 *
 * ⚠️ BU YALNIZCA BİR ETİKETTİR. Ham değer verinin kendisidir ve Dataverse sorgusunda
 * (`REPORT_COST_CENTERS`), erişim politikasında (`src/access`) ve `REPORT_COST_CENTER_LIST`te
 * DEĞİŞMEDEN kalır. Etiketlenmemiş merkez HAM hâliyle basılır: gizlemek, listeye eklenen yeni bir
 * merkezi ekrandan sessizce silerdi. Dile göre değişmez (ERP'nin adlandırması, çeviri değil).
 */

/** Ham değeri karşılaştırılabilir hâle getirir — katlama `foldTr`in aynısı (tr küçültme + ı→i) artı
 *  boşluk normalizasyonu. Düz `toLowerCase()` İ'yi bozar; "NİJERYA" ile "NIJERYA" aynı merkezdir. */
function norm(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr").replace(/ı/g, "i");
}

let built = -1;
const LABELS = new Map<string, string>();

/** Tanımlar her yüklendiğinde (sürüm değişince) bir kez kurulur. */
function labels(): Map<string, string> {
  if (built !== definitionsVersion()) {
    LABELS.clear();
    for (const [raw, canonical] of CENTER_LABEL_PAIRS) LABELS.set(norm(raw), canonical);
    built = definitionsVersion();
  }
  return LABELS;
}

/** Ekranda basılacak ad. Eşleşme yoksa ham değer geri döner. */
export function costCenterLabel(raw: string | undefined | null): string {
  const value = String(raw ?? "").trim();
  if (!value) return "";
  return labels().get(norm(value)) ?? value;
}

/**
 * Etiketin ARKASINDAKİ ham ad — yalnızca gösterilecek bir şey varsa. Merkezin üstüne gelince ERP'deki
 * asıl yazım gösterilir: raporu D365 ile karşılaştıran ya da politikayı okuyan kişi ham değeri arar.
 */
export function costCenterOriginal(raw: string | undefined | null): string | undefined {
  const value = String(raw ?? "").trim();
  if (!value) return undefined;
  const label = labels().get(norm(value));
  return label && label !== value ? value : undefined;
}
