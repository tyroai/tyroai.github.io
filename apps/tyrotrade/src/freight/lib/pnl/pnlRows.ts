import type {
  BudgetPnlMonth,
  PnlExportYear,
  PnlSegmentGroup,
  RealizedPnlMonth,
} from "@/freight/data/pnlExports";
import type {
  PnlStatement,
  PnlStatementLine,
  PnlStatementSegment,
  PnlStatementValues,
} from "@/freight/data/pnlStatements";

/**
 * K&Z verisi ↔ Dataverse satırları. İki yön de burada ve SAF: içe aktarma `toRows` ile yazar,
 * ekran `fromRows` ile okur; gidip gelmenin veriyi değiştirmediği testle çivili.
 *
 * - `tyro_TradePnlMonth`: mali yıl × ay × gerçekleşen/bütçe × segment. Segment boş = ayın konsolidesi;
 *   tür `year` = yılın künyesi (bütçesi var mı, segment grupları). "Yok" (`null`) ile "boş" (`[]`)
 *   ayrımı künyede ve konsolide satırda bayrakla taşınır — ekran ikisini farklı çiziyor.
 * - `tyro_TradePnlStatementLine`: rapor ayı × segment × K&Z satırı, sunum tablosunun altı kolonu.
 */

export const MONTH_SET = "tyro_tradepnlmonths";
export const LINE_SET = "tyro_tradepnlstatementlines";

export interface PnlData {
  /** Mali yıl → aylık rakamlar (eski `PNL_EXPORTS`). */
  exports: Record<string, PnlExportYear>;
  /** Rapor ayı → sunum tablosu (eski `PNL_STATEMENT_ARCHIVE`). */
  archive: Record<string, PnlStatement>;
}

export interface MonthRow {
  tyro_name: string;
  tyro_kind: "realized" | "budget" | "year";
  tyro_fiscalyear: string;
  tyro_month: string | null;
  tyro_segment: string | null;
  tyro_sortorder: number;
  tyro_hassegments: boolean;
  tyro_hasbudget: boolean;
  tyro_segmentgroups: string | null;
  tyro_volumeton: number | null;
  tyro_revenueusd: number | null;
  tyro_plusd: number | null;
  tyro_fixcostusd: number | null;
  tyro_ebitdausd: number | null;
  tyro_tradebudgetusd: number | null;
  tyro_netplusd: number | null;
}

export interface LineRow {
  tyro_name: string;
  tyro_reportmonth: string;
  tyro_fiscalyear: string;
  tyro_nextmonth: string | null;
  tyro_source: string;
  tyro_segmentid: string;
  tyro_segmentname: string;
  tyro_parentid: string | null;
  tyro_isgroup: boolean;
  tyro_sortorder: number;
  tyro_line: string;
  tyro_actualmonth: number | null;
  tyro_budgetmonth: number | null;
  tyro_actualytd: number | null;
  tyro_budgetytd: number | null;
  tyro_budgetnext: number | null;
  tyro_budgetfy: number | null;
}

export const MONTH_COLUMNS: readonly (keyof MonthRow)[] = [
  "tyro_name", "tyro_kind", "tyro_fiscalyear", "tyro_month", "tyro_segment", "tyro_sortorder",
  "tyro_hassegments", "tyro_hasbudget", "tyro_segmentgroups", "tyro_volumeton", "tyro_revenueusd",
  "tyro_plusd", "tyro_fixcostusd", "tyro_ebitdausd", "tyro_tradebudgetusd", "tyro_netplusd",
];

/** Sunum tablosunun altı kolonu, `PnlStatementValues` sırasıyla. */
const LINE_VALUE_COLUMNS = [
  "tyro_actualmonth", "tyro_budgetmonth", "tyro_actualytd", "tyro_budgetytd", "tyro_budgetnext", "tyro_budgetfy",
] as const;

export const LINE_COLUMNS: readonly (keyof LineRow)[] = [
  "tyro_name", "tyro_reportmonth", "tyro_fiscalyear", "tyro_nextmonth", "tyro_source", "tyro_segmentid",
  "tyro_segmentname", "tyro_parentid", "tyro_isgroup", "tyro_sortorder", "tyro_line", ...LINE_VALUE_COLUMNS,
];

const EMPTY_VALUES = {
  tyro_volumeton: null, tyro_revenueusd: null, tyro_plusd: null, tyro_fixcostusd: null,
  tyro_ebitdausd: null, tyro_tradebudgetusd: null, tyro_netplusd: null,
};

function monthRow(
  kind: MonthRow["tyro_kind"], fy: string, month: string | null, segment: string | null, sort: number,
  values: Partial<MonthRow>,
): MonthRow {
  return {
    tyro_name: kind === "year" ? `year|${fy}` : `${kind}|${fy}|${month}|${segment ?? "*"}`,
    tyro_kind: kind, tyro_fiscalyear: fy, tyro_month: month, tyro_segment: segment, tyro_sortorder: sort,
    tyro_hassegments: false, tyro_hasbudget: false, tyro_segmentgroups: null, ...EMPTY_VALUES, ...values,
  };
}

/** Veriyi Dataverse satırlarına çevirir (içe aktarmanın yazacağı hâl). */
export function toRows(data: PnlData): { months: MonthRow[]; lines: LineRow[] } {
  const months: MonthRow[] = [];
  for (const [fy, y] of Object.entries(data.exports)) {
    months.push(monthRow("year", fy, null, null, 0, {
      tyro_hasbudget: y.budget !== null,
      tyro_segmentgroups: y.segmentGroups === null ? null : JSON.stringify(y.segmentGroups),
    }));
    for (const m of y.realized) {
      months.push(monthRow("realized", fy, m.monthKey, null, 0, {
        tyro_hassegments: m.segments !== null, tyro_volumeton: m.qtyTons, tyro_revenueusd: m.revenueUsd,
        tyro_plusd: m.plUsd, tyro_fixcostusd: m.fixCostUsd, tyro_ebitdausd: m.ebitdaUsd,
        tyro_tradebudgetusd: m.tradeBudgetUsd, tyro_netplusd: m.netPlUsd,
      }));
      (m.segments ?? []).forEach((s, i) => months.push(monthRow("realized", fy, m.monthKey, s.segment, i + 1, {
        tyro_volumeton: s.qtyTons, tyro_revenueusd: s.revenueUsd, tyro_plusd: s.plUsd,
        tyro_fixcostusd: s.fixCostUsd, tyro_ebitdausd: s.ebitdaUsd, tyro_netplusd: s.netPlUsd,
      })));
    }
    for (const m of y.budget ?? []) {
      months.push(monthRow("budget", fy, m.monthKey, null, 0, {
        tyro_hassegments: m.segments !== null, tyro_volumeton: m.budgetQtyTons,
        tyro_revenueusd: m.budgetAmountUsd, tyro_netplusd: m.netPlUsd,
      }));
      (m.segments ?? []).forEach((s, i) => months.push(monthRow("budget", fy, m.monthKey, s.segment, i + 1, {
        tyro_volumeton: s.budgetQtyTons, tyro_revenueusd: s.budgetAmountUsd, tyro_netplusd: s.netPlUsd,
      })));
    }
  }
  const lines: LineRow[] = [];
  for (const st of Object.values(data.archive)) {
    st.segments.forEach((seg, i) => {
      for (const [line, vals] of Object.entries(seg.values) as [PnlStatementLine, PnlStatementValues][]) {
        const row: LineRow = {
          tyro_name: `${st.monthKey}|${seg.id}|${line}`, tyro_reportmonth: st.monthKey, tyro_fiscalyear: st.fy,
          tyro_nextmonth: st.nextMonthKey, tyro_source: st.source, tyro_segmentid: seg.id,
          tyro_segmentname: seg.name, tyro_parentid: seg.parent, tyro_isgroup: seg.group, tyro_sortorder: i,
          tyro_line: line, tyro_actualmonth: null, tyro_budgetmonth: null, tyro_actualytd: null,
          tyro_budgetytd: null, tyro_budgetnext: null, tyro_budgetfy: null,
        };
        LINE_VALUE_COLUMNS.forEach((c, k) => { row[c] = vals[k] ?? null; });
        lines.push(row);
      }
    });
  }
  return { months, lines };
}

const n = (v: number | null | undefined) => v ?? 0;
const bySort = <T extends { tyro_sortorder: number }>(a: T, b: T) => a.tyro_sortorder - b.tyro_sortorder;
const byMonth = (a: { monthKey: string }, b: { monthKey: string }) => (a.monthKey < b.monthKey ? -1 : 1);

/** Dataverse satırlarından veriyi kurar (ekranın okuduğu hâl). Boş metin `null` gelir. */
export function fromRows(months: MonthRow[], lines: LineRow[]): PnlData {
  const exports: Record<string, PnlExportYear> = {};
  for (const r of months.filter((x) => x.tyro_kind === "year")) {
    exports[r.tyro_fiscalyear] = {
      fy: r.tyro_fiscalyear, realized: [], budget: r.tyro_hasbudget ? [] : null,
      segmentGroups: r.tyro_segmentgroups ? (JSON.parse(r.tyro_segmentgroups) as PnlSegmentGroup[]) : null,
    };
  }
  const realized = new Map<string, RealizedPnlMonth>();
  const budget = new Map<string, BudgetPnlMonth>();
  for (const r of months.filter((x) => x.tyro_kind !== "year" && !x.tyro_segment)) {
    const key = `${r.tyro_fiscalyear}|${r.tyro_month}`;
    if (r.tyro_kind === "realized") {
      realized.set(key, {
        monthKey: r.tyro_month ?? "", qtyTons: n(r.tyro_volumeton), revenueUsd: n(r.tyro_revenueusd),
        plUsd: n(r.tyro_plusd), fixCostUsd: n(r.tyro_fixcostusd), ebitdaUsd: n(r.tyro_ebitdausd),
        tradeBudgetUsd: n(r.tyro_tradebudgetusd), netPlUsd: r.tyro_netplusd ?? null,
        segments: r.tyro_hassegments ? [] : null,
      });
    } else {
      budget.set(key, {
        monthKey: r.tyro_month ?? "", budgetAmountUsd: n(r.tyro_revenueusd),
        budgetQtyTons: n(r.tyro_volumeton), netPlUsd: n(r.tyro_netplusd),
        segments: r.tyro_hassegments ? [] : null,
      });
    }
  }
  for (const r of months.filter((x) => x.tyro_kind !== "year" && x.tyro_segment).sort(bySort)) {
    const key = `${r.tyro_fiscalyear}|${r.tyro_month}`;
    const segment = r.tyro_segment ?? "";
    if (r.tyro_kind === "realized") {
      realized.get(key)?.segments?.push({
        segment, qtyTons: n(r.tyro_volumeton), revenueUsd: n(r.tyro_revenueusd), plUsd: n(r.tyro_plusd),
        fixCostUsd: n(r.tyro_fixcostusd), ebitdaUsd: n(r.tyro_ebitdausd), netPlUsd: n(r.tyro_netplusd),
      });
    } else {
      budget.get(key)?.segments?.push({
        segment, budgetAmountUsd: n(r.tyro_revenueusd), budgetQtyTons: n(r.tyro_volumeton),
        netPlUsd: n(r.tyro_netplusd),
      });
    }
  }
  for (const [key, m] of realized) exports[key.split("|")[0]]?.realized.push(m);
  for (const [key, m] of budget) exports[key.split("|")[0]]?.budget?.push(m);
  for (const y of Object.values(exports)) {
    y.realized.sort(byMonth);
    y.budget?.sort(byMonth);
  }

  const archive: Record<string, PnlStatement> = {};
  const segs = new Map<string, PnlStatementSegment>();
  const order = new Map<PnlStatementSegment, number>();
  for (const r of lines) {
    const st = (archive[r.tyro_reportmonth] ??= {
      fy: r.tyro_fiscalyear, monthKey: r.tyro_reportmonth, nextMonthKey: r.tyro_nextmonth ?? null,
      source: r.tyro_source, segments: [],
    });
    const sk = `${r.tyro_reportmonth}|${r.tyro_segmentid}`;
    let seg = segs.get(sk);
    if (!seg) {
      seg = {
        id: r.tyro_segmentid, name: r.tyro_segmentname, parent: r.tyro_parentid ?? null,
        group: !!r.tyro_isgroup, values: {} as PnlStatementSegment["values"],
      };
      segs.set(sk, seg);
      order.set(seg, r.tyro_sortorder);
      st.segments.push(seg);
    }
    seg.values[r.tyro_line as PnlStatementLine] =
      LINE_VALUE_COLUMNS.map((c) => r[c] ?? null) as unknown as PnlStatementValues;
  }
  for (const st of Object.values(archive)) st.segments.sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
  return { exports, archive };
}

/** Mali yıl başına EN YENİ sunum (Kompakt sekmesi; eski `PNL_STATEMENTS`). */
export function latestStatements(archive: Record<string, PnlStatement>): Record<string, PnlStatement> {
  const out: Record<string, PnlStatement> = {};
  for (const st of Object.values(archive)) {
    if (!out[st.fy] || st.monthKey > out[st.fy].monthKey) out[st.fy] = st;
  }
  return out;
}

/** Sunumu okunabilen her ay, en yeniden eskiye (eski `PNL_STATEMENT_INDEX`). */
export function statementIndex(archive: Record<string, PnlStatement>): { fy: string; monthKey: string }[] {
  return Object.values(archive)
    .map((s) => ({ fy: s.fy, monthKey: s.monthKey }))
    .sort((a, b) => (a.monthKey < b.monthKey ? 1 : -1));
}
