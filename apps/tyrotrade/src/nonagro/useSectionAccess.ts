import * as React from "react";
import { useLocation } from "react-router-dom";
import type { AccessProfile } from "@/access";
import { definitionsVersion } from "@/freight/lib/definitions/definitionsState";
import { sectionScope } from "./sectionScope";
import { useAccess } from "@/hooks/useAccess";
import { isNonAgroPath } from "./routes";
import type { GroupSection } from "@/freight/data/costCenterGroups";

export function useSectionAccess(): AccessProfile {
  const access = useAccess();
  const { pathname } = useLocation();
  const energy = isNonAgroPath(pathname);
  const version = definitionsVersion();
  return React.useMemo(() => sectionScope(access, energy), [access, energy, version]);
}

export function useGroupSection(): GroupSection {
  return isNonAgroPath(useLocation().pathname) ? "energy" : "trade";
}
