import * as React from "react";
import { FREIGHT_ROUTES } from "@/freight/routes";
import { NONAGRO_VESSELS } from "@/nonagro/routes";
import { useSurface } from "@/nonagro/surface";
import { writeListParams } from "@/nonagro/vessels/listState";

export function voyageHref(base: string, projectNo: string): string {
  return `${base}?${writeListParams("", { p: projectNo, open: true })}`;
}

export function useVoyageHref(): (projectNo: string) => string {
  const base = useSurface() === "trade" ? FREIGHT_ROUTES.vessels : NONAGRO_VESSELS;
  return React.useCallback((projectNo: string) => voyageHref(base, projectNo), [base]);
}
