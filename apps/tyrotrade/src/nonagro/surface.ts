import * as React from "react";
import { ENERGY_OVERVIEW_DATA, ENERGY_VESSELS_DATA } from "@/nonagro/routes";

/**
 * Yeni tasarımın sayfaları iki adreste çizilir: tyroEnergy'de (`energy`) ve Trade'de (`trade`,
 * Profil › Görünüm'de yeni tasarım seçiliyken E.M Bakış ve Sefer Takibi). Fark yalnız verinin bağlı
 * olup olmaması ve birkaç etikettir; Trade'de veri her zaman bağlıdır.
 */
export type Surface = "energy" | "trade";

export const SurfaceContext = React.createContext<Surface>("energy");

export function useSurface(): Surface {
  return React.useContext(SurfaceContext);
}

/** Overview rakamları gerçek mi; değilse ekran boş modelle çizilir (`overview/blank.ts`). */
export function useOverviewLive(): boolean {
  return useSurface() === "trade" || ENERGY_OVERVIEW_DATA;
}

/** Vessel Ops sefer kümesi gerçek mi; değilse ekran boş kümeyle çizilir (`useVesselOps`). */
export function useVesselsLive(): boolean {
  return useSurface() === "trade" || ENERGY_VESSELS_DATA;
}
