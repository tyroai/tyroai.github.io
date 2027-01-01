import type {
  BudgetPnlSegment,
  PnlSegmentGroup,
  RealizedPnlSegment,
} from "@/freight/data/pnlExports";


import { VIEW_GROUP_EXTRAS } from "@/lib/fixtures/world";
export { VIEW_GROUP_EXTRAS };

export function viewChildren(g: PnlSegmentGroup): string[] {
  const extra = (VIEW_GROUP_EXTRAS[g.parent] ?? []).filter((n) => !g.children.includes(n));
  if (!extra.length) return [...g.children];
  const own = g.children.indexOf(g.parent);
  return own < 0 ? [...g.children, ...extra] : [...g.children.slice(0, own), ...extra, ...g.children.slice(own)];
}

export function viewExtrasUsed(
  segLists: readonly (readonly { segment: string }[] | null | undefined)[],
  groups: readonly PnlSegmentGroup[] | null | undefined,
): { parent: string; extras: string[] }[] {
  const out: { parent: string; extras: string[] }[] = [];
  for (const g of groups ?? []) {
    const extra = (VIEW_GROUP_EXTRAS[g.parent] ?? []).filter((n) => !g.children.includes(n));
    const seen = extra.filter((n) => segLists.some((l) => l?.some((x) => x.segment === n)));
    if (seen.length) out.push({ parent: g.parent, extras: seen });
  }
  return out;
}
export type SegNode<T> = {
  label: string;
  value: T;
  children: readonly { label: string; value: T }[];
};

export function buildSegTree<T extends { segment: string }>(
  segs: readonly T[],
  groups: readonly PnlSegmentGroup[] | null | undefined,
  sum: (rows: readonly T[]) => T,
): SegNode<T>[] {
  const nodes: SegNode<T>[] = segs.map((sg) => ({
    label: sg.segment,
    value: sg,
    children: [],
  }));
  if (!groups?.length) return nodes;

  const taken = new Set<string>();
  for (const g of groups) {
    const members = viewChildren(g)
      .map((name) => segs.find((sg) => sg.segment === name))
      .filter((sg): sg is T => sg !== undefined && !taken.has(sg.segment));
    if (members.length < 2) continue;
    const at = nodes.findIndex((n) => n.label === g.parent);
    if (at < 0) continue;
    for (const m of members) taken.add(m.segment);
    nodes[at] = {
      label: g.parent,
      value: sum(members),
      children: members.map((m) => ({ label: m.segment, value: m })),
    };
  }
  return nodes.filter((n) => n.children.length > 0 || !taken.has(n.label));
}

export function sumRealizedSegs(rows: readonly RealizedPnlSegment[]): RealizedPnlSegment {
  return rows.reduce(
    (a, r) => ({
      segment: a.segment,
      qtyTons: a.qtyTons + r.qtyTons,
      revenueUsd: a.revenueUsd + r.revenueUsd,
      plUsd: a.plUsd + r.plUsd,
      fixCostUsd: a.fixCostUsd + r.fixCostUsd,
      ebitdaUsd: a.ebitdaUsd + r.ebitdaUsd,
      netPlUsd: a.netPlUsd + r.netPlUsd,
    }),
    {
      segment: rows[0]?.segment ?? "",
      qtyTons: 0, revenueUsd: 0, plUsd: 0, fixCostUsd: 0, ebitdaUsd: 0,
      netPlUsd: 0,
    },
  );
}

export function sumBudgetSegs(rows: readonly BudgetPnlSegment[]): BudgetPnlSegment {
  return rows.reduce(
    (a, r) => ({
      segment: a.segment,
      budgetAmountUsd: a.budgetAmountUsd + r.budgetAmountUsd,
      budgetQtyTons: a.budgetQtyTons + r.budgetQtyTons,
      netPlUsd: a.netPlUsd + r.netPlUsd,
    }),
    { segment: rows[0]?.segment ?? "", budgetAmountUsd: 0, budgetQtyTons: 0, netPlUsd: 0 },
  );
}
