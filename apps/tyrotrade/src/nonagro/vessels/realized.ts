import type { ProjectRealizedPnl } from "@/freight/hooks/useProjectRealizedPnl";
import { usdM } from "./fmt";

type T = (k: string, v?: Record<string, string | number>) => string;

/** Gerçekleşen K&Z hücresi: yükleniyor, yüklenemedi ve "henüz yok" ayrı yazılır. */
export function realizedCell(real: ProjectRealizedPnl, t: T, pct: (v: number) => string) {
  if (real.fetching && !real.any) return { value: "…", sub: t("evo.det.loading"), tone: "evo-mut" };
  if (real.error && !real.any) return { value: "—", sub: t("evo.det.failed"), tone: "evo-mut" };
  if (!real.any) return { value: "—", sub: t("evo.det.noRealized"), tone: "evo-mut" };
  return {
    value: usdM(real.pl),
    sub: real.margin !== null ? t("evo.det.margin", { v: pct(real.margin) }) : "",
    tone: real.pl > 0 ? "evo-pos" : real.pl < 0 ? "evo-neg" : "",
  };
}
