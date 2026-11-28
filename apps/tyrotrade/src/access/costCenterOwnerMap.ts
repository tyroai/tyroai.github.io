import { costCenterLabel } from "@/freight/data/costCenterLabels";
import { normalizeUpn, type SecurityRow } from "@/access/securityTable";

/**
 * Maliyet merkezi sorumlu haritası — SAF (ağ yok, React yok). Uygulama (`costCenterOwnersStore.ts`)
 * ve haftalık posta işi (`scripts/alerts-mail/owners.mjs`) aynı tarifi kullanır; iki kopya,
 * ekranda bir kişi postada başka biri demek olurdu.
 */

export interface CostCenterOwner {
  name: string;
  upn: string;
}

/** Kanonik merkez adı → sorumlular (ada göre sıralı). */
export type CostCenterOwnerMap = ReadonlyMap<string, readonly CostCenterOwner[]>;

/**
 * Satırlardan sorumlu haritası (saf; Güvenlik sayfası elindeki satırlarla, testler fikstürle
 * çağırır). Ad bulunamazsa adres yazılır — sorumlu sessizce düşmesin.
 */
export function buildOwnerMap(
  rows: readonly Pick<SecurityRow, "upn" | "ownedCostCenters">[],
  names: ReadonlyMap<string, string>,
): CostCenterOwnerMap {
  const map = new Map<string, CostCenterOwner[]>();
  for (const row of rows) {
    const upn = normalizeUpn(row.upn);
    for (const center of row.ownedCostCenters) {
      const list = map.get(center) ?? [];
      list.push({ upn, name: names.get(upn) ?? upn });
      map.set(center, list);
    }
  }
  for (const list of map.values()) list.sort((a, b) => a.name.localeCompare(b.name, "tr"));
  return map;
}

/**
 * Merkezin sorumluları; yoksa boş dizi. Ad KANONİK ada göre aranır (`costCenterLabel`): uyarının
 * merkezi zaten kanonik geliyor ama ham bir ERP adı (`MES/FAISAL`) düşerse de doğru kişiye çözülür.
 */
export function ownersOf(map: CostCenterOwnerMap, center: string | null | undefined): readonly CostCenterOwner[] {
  const key = costCenterLabel(center ?? "");
  return (key && map.get(key)) || [];
}
