import * as React from "react";
import { expenseLabel } from "@/freight/lib/dataverse/expenseNames";
import { SHARED_EXPENSE_CODES, realizedGroup } from "@/freight/lib/expenseGrouping";
import { useExpenseNames } from "@/freight/hooks/useExpenseNames";
import type { Project } from "@/freight/lib/dataverse/entities";

export interface RealizedRecord {
  expenseNum: string;
  usd: number;
  nativeAmount: number;
  currency: string;
  rate: number;
  accountType: number | null;
  description: string;
  transDate: string | null;
}

export interface RealizedItem {
  key: string;
  code: string;
  name: string;
  totalUsd: number;
  rowCount: number;
  records: RealizedRecord[];
}

export interface EstimateItem {
  code: string;
  name: string;
  unitPriceUsd: number;
  tons: number;
  totalUsd: number;
}

export function useExpenseComparison(project: Project, realizedRows: Record<string, unknown>[]) {
  const realizedItems = React.useMemo<RealizedItem[]>(() => {
    const byCode = new Map<string, RealizedItem>();
    for (const r of realizedRows) {
      const raw = r["mserp_amountcur_usd"];
      const usd = Number(raw);
      if (raw === undefined || raw === null || !Number.isFinite(usd)) continue;
      const { key, code, name } = realizedGroup(r);
      const record: RealizedRecord = {
        expenseNum: String(r["mserp_expensenum"] ?? "").trim(),
        usd,
        nativeAmount: Number(r["mserp_amountcur"]) || 0,
        currency:
          String(r["mserp_currencycode"] ?? "").trim().toUpperCase() || "USD",
        rate: Number(r["mserp_exchratesecond"]) || 1,
        accountType:
          r["mserp_accounttype"] === undefined ||
          r["mserp_accounttype"] === null
            ? null
            : Number(r["mserp_accounttype"]),
        description: String(r["mserp_description"] ?? "").trim(),
        transDate:
          typeof r["mserp_transdate"] === "string" && r["mserp_transdate"]
            ? (r["mserp_transdate"] as string)
            : null,
      };
      const item = byCode.get(key);
      if (item) {
        item.totalUsd += usd;
        item.rowCount += 1;
        item.records.push(record);
      } else {
        byCode.set(key, {
          key,
          code,
          name,
          totalUsd: usd,
          rowCount: 1,
          records: [record],
        });
      }
    }
    const items = [...byCode.values()];
    for (const it of items)
      it.records.sort((a, b) => Math.abs(b.usd) - Math.abs(a.usd));
    return items.sort((a, b) => Math.abs(b.totalUsd) - Math.abs(a.totalUsd));
  }, [realizedRows]);

  const company = project.vesselPlan?.companyId ?? "";
  const estimateCodeList = React.useMemo(
    () => (project.costEstimateLines ?? []).map((l) => (l.code ?? "").trim()).filter(Boolean),
    [project.costEstimateLines]
  );
  const namesVersion = useExpenseNames(company, estimateCodeList);

  const estimateItems = React.useMemo<EstimateItem[]>(() => {
    const nameByCode = new Map<string, string>();
    for (const r of realizedItems) {
      if (r.code !== "—" && r.name !== r.code && !SHARED_EXPENSE_CODES.has(r.code))
        nameByCode.set(r.code, r.name);
    }
    const lines = project.costEstimateLines ?? [];
    return lines
      .map((l) => {
        const code = (l.code ?? "").trim() || "—";
        const ownName = (l.name ?? "").trim();
        const hasRealName =
          ownName.length > 0 && ownName !== code && ownName !== "Diğer";
        const looked = expenseLabel(company, code);
        return {
          code,
          name: hasRealName
            ? ownName
            : (nameByCode.get(code) ?? (looked !== code ? looked : ownName || code)),
          unitPriceUsd: l.unitPriceUsd,
          tons: l.tons,
          totalUsd: l.totalUsd,
        };
      })
      .sort((a, b) => b.totalUsd - a.totalUsd);
  }, [project.costEstimateLines, realizedItems, company, namesVersion]);

  const estimateCodes = React.useMemo(
    () => new Set(estimateItems.map((e) => e.code).filter((c) => c !== "—")),
    [estimateItems]
  );
  const realizedCodes = React.useMemo(
    () => new Set(realizedItems.map((r) => r.code).filter((c) => c !== "—")),
    [realizedItems]
  );

  return { realizedItems, estimateItems, estimateCodes, realizedCodes };
}
