import type { AccessProfile } from "@/access";
import { COST_CENTER_LIST, ENERGY_CENTERS } from "@/freight/lib/definitions/definitionsState";

/**
 * Sabit Giderler'in merkez kapsamı, bölüme göre (`useSectionAccess`in saf hesabı; kancanın dışında
 * ki test edilebilsin). tyroEnergy'de kapsam `tyro_energysection` işaretli merkezlerin TAMAMI,
 * tyroTrade'de o merkezler kişinin kapsamından ÇIKARILIR. Satırlar ayrıca bölüme göre süzülür
 * (`sectionOf`): tyroEnergy'nin şirketinin (TUSA) Energy işaretsiz merkezi (HQ - SHARED COSTS)
 * Trade kapsamında kalır ama o şirketin satırı yalnız tyroEnergy'de sayılır.
 */
export function sectionScope(access: AccessProfile, energy: boolean): AccessProfile {
  if (energy) {
    const centers = new Set(ENERGY_CENTERS) as AccessProfile["costCenters"];
    return { ...access, costCenters: centers, section: "energy" as const };
  }
  /* ⚠️ TRADE'DE ENERGY MERKEZLERİ YOK (istek üzerine): dört merkez (eski adlarıyla) yalnız
     tyroEnergy'de raporlanır. Tüm merkezlere yetkili kişide kapsam "tüm Trade merkezleri" olur;
     `tradeWide` kısıtlı-görünüm şeridini kapalı tutar, çünkü kişinin kendisi kısıtlı değil. */
  if (ENERGY_CENTERS.size === 0) return access;
  const base = access.costCenters === "all" ? COST_CENTER_LIST : [...access.costCenters];
  const centers = new Set(base.filter((c) => !ENERGY_CENTERS.has(c))) as AccessProfile["costCenters"];
  return { ...access, costCenters: centers, tradeWide: access.costCenters === "all" };
}
