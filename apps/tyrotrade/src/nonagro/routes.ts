
export interface NonAgroPage {
  id: string;
  path: string;
  labelKey: string;
}

export const NONAGRO_HOME = "/energy/fixed-costs";
export const NONAGRO_OVERVIEW = "/energy/overview";
export const NONAGRO_VESSELS = "/energy/vessel-ops";

export const ENERGY_OVERVIEW_ENABLED = false;

export const ENERGY_OVERVIEW_DATA = false;

export const ENERGY_VESSELS_DATA = false;

const OVERVIEW_PAGE: NonAgroPage = { id: "nonagro-overview", path: NONAGRO_OVERVIEW, labelKey: "nav.energyOverview" };
const VESSELS_PAGE: NonAgroPage = { id: "nonagro-vessels", path: NONAGRO_VESSELS, labelKey: "nav.vessels" };
const FIXED_COSTS_PAGE: NonAgroPage = { id: "nonagro-fixed-costs", path: NONAGRO_HOME, labelKey: "nav.fixedCosts" };

export const NONAGRO_PAGES: readonly NonAgroPage[] = ENERGY_OVERVIEW_ENABLED
  ? [OVERVIEW_PAGE, VESSELS_PAGE, FIXED_COSTS_PAGE]
  : [FIXED_COSTS_PAGE];

export const NONAGRO_ROUTE_IDS: readonly string[] = [OVERVIEW_PAGE.id, VESSELS_PAGE.id, FIXED_COSTS_PAGE.id];

export function isNonAgroPath(pathname: string): boolean {
  return ["/energy", "/nonagro"].some((root) => pathname === root || pathname.startsWith(`${root}/`));
}
