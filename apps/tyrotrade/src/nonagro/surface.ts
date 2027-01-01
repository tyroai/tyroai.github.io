import * as React from "react";
import { ENERGY_OVERVIEW_DATA, ENERGY_VESSELS_DATA } from "@/nonagro/routes";

export type Surface = "energy" | "trade";

export const SurfaceContext = React.createContext<Surface>("energy");

export function useSurface(): Surface {
  return React.useContext(SurfaceContext);
}

export function useOverviewLive(): boolean {
  return useSurface() === "trade" || ENERGY_OVERVIEW_DATA;
}

export function useVesselsLive(): boolean {
  return useSurface() === "trade" || ENERGY_VESSELS_DATA;
}
