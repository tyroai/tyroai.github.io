import * as React from "react";
import { scopeProjectsBySegment } from "@/access";
import { useAccess } from "@/hooks/useAccess";
import type { Project } from "@/freight/lib/dataverse/entities";

type Row = Record<string, unknown>;

/**
 * Projeler (`/data`) sayfasının segment kapsamı — Sefer Takibi ile aynı kural
 * (`scopeProjectsBySegment`). İki şey döner:
 *   projects  izinli proje kümesi; süzgeç seçenekleri ve alt sekmeler bundan türer
 *   byScope   Excel çıktısının satırlarını aynı kapsamla süzer (tam liste çıktıdan sızmasın)
 * Kapsamsız kullanıcıda ikisi de girdiyi aynı referansla döndürür.
 */
export function useInspectorSegmentScope(all: Project[], projectRows: Row[], subProjectRows: Row[]) {
  const access = useAccess();
  const projects = React.useMemo(
    () => scopeProjectsBySegment(all, access) as Project[],
    [all, access],
  );
  const scope = access.vesselSegments;
  const ids = React.useMemo(() => {
    if (scope === "all") return null;
    const projIds = new Set(
      projectRows
        .filter((r) => scope.has(String(r["mserp_tryprojectsegment"] ?? "")))
        .map((r) => String(r["mserp_projid"] ?? "")),
    );
    const subIds = new Set(
      subProjectRows
        .filter((r) => projIds.has(String(r["mserp_projid"] ?? "")))
        .map((r) => String(r["mserp_subprojectid"] ?? "")),
    );
    return { projIds, subIds };
  }, [scope, projectRows, subProjectRows]);
  const byScope = React.useCallback(
    (rows: Row[], key: string, set: "projIds" | "subIds" = "projIds") =>
      ids ? rows.filter((r) => ids[set].has(String(r[key] ?? ""))) : rows,
    [ids],
  );
  return { projects, byScope };
}
