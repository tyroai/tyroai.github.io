import * as React from "react";
import { dvApi } from "@/lib/dataverse";
import { fetchUserNames } from "@/access/securityClient";
import { SECURITY_SET, parseSecurityRow } from "@/access/securityTable";
import { buildOwnerMap, type CostCenterOwnerMap } from "@/access/costCenterOwnerMap";

export { buildOwnerMap, ownersOf } from "@/access/costCenterOwnerMap";
export type { CostCenterOwner, CostCenterOwnerMap } from "@/access/costCenterOwnerMap";

/**
 * Maliyet merkezi SORUMLULARI — yetki tablosunun `tyro_ownedcostcenters` alanından.
 *
 * Sorumlu bir YETKİ değil, bir etikettir: bildirimlerde merkezin altında yazan ad ve haftalık
 * uyarı postasının alıcısı. Kim neyi GÖREBİLİR sorusu `tyro_costcenters`te (Güvenlik sayfası);
 * bu alan "merkezin sahibi kim" sorusunu cevaplar. Bir merkezin bir ya da iki sorumlusu olabilir.
 *
 * Eskiden `costCenterOwners.ts`te elle yazılıydı ve kişi listesini (`people.ts`) herkese açık
 * pakete çekiyordu; artık Güvenlik sayfasından yönetiliyor ve paket kişi listesi taşımıyor.
 *
 * Okuma tyro Trade User rolüyle (tablo + `systemuser` okuması). Liste herkes için
 * aynı olduğu için sekme başına BİR KEZ okunur ve bellekte tutulur; çıkışta silinir.
 */

const EMPTY: CostCenterOwnerMap = new Map();

/* ── Sekme başına tek okuma ──────────────────────────────────────────── */

let current: CostCenterOwnerMap = EMPTY;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

async function load(): Promise<void> {
  const data = (await dvApi(
    `/${SECURITY_SET}?$select=tyro_useremail,tyro_ownedcostcenters&$filter=tyro_ownedcostcenters ne null`,
  )) as { value?: Record<string, unknown>[] } | null;
  // Değer çözümü tablonun tek tarifinden (`parseSecurityRow`); yalnız iki alan isteniyor.
  const rows = (data?.value ?? []).map(parseSecurityRow);
  // Ad sorgusu düşerse adresle yazılır; sorumlu bir etiket, kapı değil.
  const names = await fetchUserNames(rows.map((r) => r.upn)).catch(() => new Map<string, string>());
  current = buildOwnerMap(rows, names);
  listeners.forEach((fn) => fn());
}

function ensureLoaded(): void {
  if (loading) return;
  // Okunamazsa liste boş kalır (sorumlu satırı çizilmez) ve bir sonraki açılışta yeniden denenir.
  loading = load().catch(() => {
    loading = null;
  });
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Güvenlik sayfası bir satırı kaydedince listeyi tazelemek için. */
export function invalidateCostCenterOwners(): void {
  loading = null;
  ensureLoaded();
}

/** Çıkışta: bir sonraki oturum öncekinin listesini görmesin. */
export function clearCostCenterOwners(): void {
  current = EMPTY;
  loading = null;
  listeners.forEach((fn) => fn());
}

/**
 * Liste okundu mu? Okunmadıysa (yükleniyor ya da okunamadı) harita boştur ama bu "sorumlu yok"
 * demek değildir; satır "sorumlu atanmamış" yerine yer tutucu çizer ("soramadık ≠ veri yok").
 */
export function ownersKnown(map: CostCenterOwnerMap): boolean {
  return map !== EMPTY;
}

/** Sorumlu haritası; ilk çağrıda tablodan okunur (boş harita ile başlar). */
export function useCostCenterOwners(): CostCenterOwnerMap {
  React.useEffect(() => ensureLoaded(), []);
  return React.useSyncExternalStore(subscribe, () => current, () => EMPTY);
}
