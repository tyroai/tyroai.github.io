/**
 * Canlı K&Z tablosunun Power BI (Fabric) sürümü: ara servisin `emBiRealized` cevabını canlı
 * tablonun satır şekline (`RealizedPLTableData`) çevirir, böylece AYNI `RealizedPLTable` çizer.
 * Rakamlar BI'ın kendi ölçüleri; yüzde canlı tabloyla aynı formülle (gerçekleşen ÷ bütçe).
 * Aya basınca açılan proje kırılımı ayrı istekle gelir (`emBiMonthDetail`, aşağıda); `projectCount` 0.
 */
import type { RealizedPLMonthDetail, RealizedPLMonthRow, RealizedPLProjectRow, RealizedPLTableData } from "./realizedPLTable";
import { fyMonthLabelFromKey } from "@/freight/lib/monthLabel";

/** Ara servisin tek ay satırı (`api/lib/emBiRealized.js` › `toMonths`). */
export interface EmBiMonth {
  monthKey: string;
  projQtyTons: number;
  projRevenueUsd: number;
  projPLUsd: number;
  budgetUsd: number;
  realQtyTons: number;
  realRevenueUsd: number;
  realPLUsd: number;
}

export interface EmBiRealized {
  fy: number;
  months: EmBiMonth[];
  /** Modelin son yenilenme anı (BI'ın kendi damgası), yoksa null. */
  etlDate: string | null;
  fetchedAt: string;
}

const pct = (pl: number, budget: number) => (budget !== 0 ? (pl / budget) * 100 : null);
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

export function buildEmBiTable(
  data: EmBiRealized,
  totalLabel: string,
  now: Date = new Date(),
): RealizedPLTableData {
  const nowKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const rows: RealizedPLMonthRow[] = data.months.map((m) => {
    const row = {
      monthKey: m.monthKey,
      monthLabel: fyMonthLabelFromKey(m.monthKey),
      projQtyTons: n(m.projQtyTons),
      projRevenueUsd: n(m.projRevenueUsd),
      projPLUsd: n(m.projPLUsd),
      budgetUsd: n(m.budgetUsd),
      realQtyTons: n(m.realQtyTons),
      realRevenueUsd: n(m.realRevenueUsd),
      realPLUsd: n(m.realPLUsd),
      isFuture: m.monthKey > nowKey,
      projectCount: 0,
    };
    return { ...row, plToBudgetPct: pct(row.realPLUsd, row.budgetUsd) };
  });
  const sum = (k: keyof EmBiMonth) => rows.reduce((s, r) => s + n(r[k as keyof RealizedPLMonthRow]), 0);
  const total: RealizedPLMonthRow = {
    monthKey: "TOTAL",
    monthLabel: totalLabel,
    projQtyTons: sum("projQtyTons"),
    projRevenueUsd: sum("projRevenueUsd"),
    projPLUsd: sum("projPLUsd"),
    budgetUsd: sum("budgetUsd"),
    realQtyTons: sum("realQtyTons"),
    realRevenueUsd: sum("realRevenueUsd"),
    realPLUsd: sum("realPLUsd"),
    plToBudgetPct: null,
    isFuture: false,
    projectCount: 0,
  };
  total.plToBudgetPct = pct(total.realPLUsd, total.budgetUsd);
  return { rows, total };
}

/** Ara servisin ay ayrıntısındaki tek proje (`api/lib/emBiRealized.js` › `toProjects`). */
export interface EmBiProject {
  projectNo: string;
  projectName: string;
  segment: string | null;
  vesselName: string | null;
  projQtyTons: number;
  projRevenueUsd: number;
  projPLUsd: number;
  realQtyTons: number;
  realRevenueUsd: number;
  realPLUsd: number;
}

export interface EmBiMonthDetailData {
  monthKey: string;
  projects: EmBiProject[];
  fetchedAt: string;
}

/**
 * Ay ayrıntısı → canlı tablonun ay dökümüyle AYNI şekil (`RealizedPLMonthDetail`), böylece aynı
 * paneller çizer. Tahmin listesi tahmini rakamı olan, gerçekleşen listesi gerçekleşeni olan
 * projeler; bütçe yuvası canlı dökümün kuralıyla (tahminde ayın bütçesi, gerçekleşende kendi K&Z'si).
 * Ayın bütçesi tablonun kendi satırından gelir — BI'da proje düzeyinde bütçe yok.
 */
export function buildEmBiMonthDetail(
  data: EmBiMonthDetailData,
  monthLabel: string,
  monthBudgetUsd: number,
): RealizedPLMonthDetail {
  const base = (p: EmBiProject) => ({
    projectNo: p.projectNo,
    projectName: p.projectName,
    vesselName: p.vesselName ?? undefined,
    segment: p.segment ?? undefined,
  });
  const projected: RealizedPLProjectRow[] = [];
  const realized: RealizedPLProjectRow[] = [];
  for (const p of data.projects) {
    if (n(p.projQtyTons) || n(p.projRevenueUsd) || n(p.projPLUsd)) {
      projected.push({ ...base(p), qtyTons: n(p.projQtyTons), revenueUsd: n(p.projRevenueUsd), plUsd: n(p.projPLUsd), budgetUsd: monthBudgetUsd });
    }
    if (n(p.realQtyTons) || n(p.realRevenueUsd) || n(p.realPLUsd)) {
      realized.push({ ...base(p), qtyTons: n(p.realQtyTons), revenueUsd: n(p.realRevenueUsd), plUsd: n(p.realPLUsd), budgetUsd: n(p.realPLUsd) });
    }
  }
  projected.sort((a, b) => b.plUsd - a.plUsd);
  realized.sort((a, b) => b.plUsd - a.plUsd);
  return { monthKey: data.monthKey, monthLabel, monthBudgetUsd, projected, realized };
}
