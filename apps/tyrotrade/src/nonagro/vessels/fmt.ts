import { formatCompactCurrency, formatCurrency, formatDate, formatDateShort, formatNumber } from "@/freight/lib/format";
import type { ErpStatus } from "./erpStatus";
import type { Reason, Voyage } from "./model";
import { useEvoLocale } from "./strings";

export const usdM = (v: number) => formatCompactCurrency(v, "USD");
export const usd = (v: number) => formatCurrency(v, "USD");
export const tons = (v: number) => formatNumber(v, 0);
export const day = (iso: string | null | undefined) => formatDateShort(iso ?? null);
export const dayY = (iso: string | null | undefined) => formatDate(iso ?? null);

export function useReasonText() {
  const { t } = useEvoLocale();
  return (r: Reason) =>
    r.key === "dem" || r.key === "unpaid"
      ? t(`evo.reason.${r.key}`, { usd: usdM(r.usd ?? 0) })
      : r.key === "wait"
        ? t("evo.reason.wait", { n: r.days ?? 0 })
        : r.key === "arrives"
          ? t("evo.reason.arrives", { date: dayY(r.date) })
          : t(`evo.reason.${r.key}`);
}

export function usePct() {
  const { t } = useEvoLocale();
  return (v: number) => t("evo.pct", { v: formatNumber(Math.round(v)) });
}

export function useMargin() {
  const { t } = useEvoLocale();
  return (v: number) => t("evo.pct", { v: formatNumber(v, 1) });
}

export function useVoyageName() {
  const { t } = useEvoLocale();
  return (v: Pick<Voyage, "vessel" | "stage" | "title" | "project" | "cargo">) =>
    v.vessel ??
    (v.project.deliveryMode === "Konteyner" || /\b(CONTAINER|KONTEYNER|CTR)\b/i.test(v.title)
      ? `${t("evo.container")} · ${v.cargo.productName}`
      : v.stage === "tbn"
        ? t("evo.noVessel")
        : v.title);
}

export function useErpLabel() {
  const { t } = useEvoLocale();
  return (s: ErpStatus) => (s.key === "projOpen" || s.key === "projClosed" ? t(`evo.erp.${s.key}`) : s.raw);
}
