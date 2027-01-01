import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon";
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon";
import type { Point } from "@/freight/components/dashboard/pnlPoint";
import { pnlRealizedSums } from "@/freight/components/dashboard/pnlYear";
import { PnlStatementView } from "@/freight/components/dashboard/PnlStatementView";
import type { EmOverviewModel } from "@/freight/hooks/useEmOverview";
import { formatNumber } from "@/freight/lib/format";
import { usePnlData } from "@/freight/lib/pnl/pnlStore";
import { buildSegTree, sumBudgetSegs, sumRealizedSegs, viewExtrasUsed } from "@/freight/lib/segmentTree";
import { budgetDeepInsights } from "./model";
import { Chevron, usePct } from "./parts";
import { PnlEmpty } from "./PnlEmpty";
import { EoSheet, Kpis, Note, Section, TyroNote } from "./sheet";
import { useEoLocale as useLocale } from "./strings";
import type { EnergyOverviewViewModel } from "./useEnergyOverviewModel";

const num = (v: number) => formatNumber(Math.round(v));
type Cells = (number | null)[];
type SegRow = { name: string; cells: Cells; children?: { name: string; cells: Cells }[] };

function MonthRows({
  id,
  label,
  cells,
  segments,
  open,
  focus,
  onToggle,
  empty,
}: {
  id: string;
  label: string;
  cells: Cells;
  segments: SegRow[] | null;
  open: boolean;
  focus: boolean;
  onToggle: () => void;
  empty: string;
}) {
  const [openGroup, setOpenGroup] = React.useState<string | null>(null);
  const td = (v: number | null, k: number) => (
    <td key={k} className={v != null && v < 0 ? "eo-neg" : undefined}>{v == null ? "—" : num(v)}</td>
  );
  return (
    <>
      <tr data-month={id} data-focus={focus ? "" : undefined} data-open={open ? "" : undefined} onClick={onToggle}>
        <td>
          <button type="button" className="eo-rowbtn" aria-expanded={open}>
            <Chevron />
            {label}
          </button>
        </td>
        {cells.map(td)}
      </tr>
      {open &&
        (segments && segments.length > 0 ? (
          segments.map((s) => {
            const isGroup = !!s.children?.length;
            const gOpen = isGroup && openGroup === s.name;
            const toggleGroup = () => setOpenGroup((cur) => (cur === s.name ? null : s.name));
            return (
              <React.Fragment key={s.name}>
                <tr className="sub" data-group={isGroup ? "" : undefined} data-open={gOpen ? "" : undefined} onClick={isGroup ? toggleGroup : undefined}>
                  <td>
                    {isGroup ? (
                      <button type="button" className="eo-rowbtn" aria-expanded={gOpen} onClick={(e) => { e.stopPropagation(); toggleGroup(); }}>
                        <Chevron />
                        {s.name}
                      </button>
                    ) : (
                      s.name
                    )}
                  </td>
                  {s.cells.map(td)}
                </tr>
                {gOpen &&
                  s.children!.map((c) => (
                    <tr key={s.name + "|" + c.name} className="sub child">
                      <td>{c.name}</td>
                      {c.cells.map(td)}
                    </tr>
                  ))}
              </React.Fragment>
            );
          })
        ) : (
          <tr className="sub">
            <td colSpan={cells.length + 1}>{empty}</td>
          </tr>
        ))}
    </>
  );
}

export function BudgetSheet({
  vm,
  m,
  open,
  month,
  onOpenChange,
}: {
  vm: EmOverviewModel;
  m: EnergyOverviewViewModel;
  open: boolean;
  month: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useLocale();
  const pct = usePct();
  const [view, setView] = React.useState<"list" | "statement">("list");
  const [openRow, setOpenRow] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const body = React.useRef<HTMLDivElement>(null);
  const pnl = usePnlData();
  const statement = m.segments || m.pnlStatus === "blank" ? null : (pnl.data?.statements?.[vm.fyShortLabel] ?? null);
  const groups = m.segments ? null : (pnl.data?.exports?.[vm.fyShortLabel]?.segmentGroups ?? null);

  React.useEffect(() => {
    if (!open) return;
    setOpenRow(month ? `b:${month}` : null);
    if (!month) return;
    const id = requestAnimationFrame(() => body.current?.querySelector(`[data-month="b:${month}"]`)?.scrollIntoView({ block: "center" }));
    return () => cancelAnimationFrame(id);
  }, [open, month]);

  const budget = m.points.filter((p): p is Point & { budget: NonNullable<Point["budget"]> } => !!p.budget);
  const real = m.points.filter((p): p is Point & { realized: NonNullable<Point["realized"]> } => !!p.realized);
  const b = m.budget;
  const variance = b ? b.realized - b.ytd : null;
  const sums = pnlRealizedSums(real.map((p) => p.realized));
  const plLabel = sums.usesNet ? t("dash.pnl.realizedNetPl") : t("dash.pnl.pl");
  const pending = (title: string, note: string) => (
    <Note>
      <b>{title}.</b> {note}
    </Note>
  );
  const sumOf = (rows: Cells[]) => rows.reduce<number[]>((acc, r) => r.map((v, i) => (acc[i] ?? 0) + (v ?? 0)), []);
  const bCells = (p: (typeof budget)[number]): Cells => [p.budget.budgetAmountUsd, p.budget.budgetQtyTons, p.budget.netPlUsd];
  const rCells = (p: (typeof real)[number]): Cells => {
    const r = p.realized;
    return [r.qtyTons, r.revenueUsd, r.plUsd, r.fixCostUsd, r.ebitdaUsd, r.netPlUsd ?? r.plUsd];
  };
  type BSeg = NonNullable<(typeof budget)[number]["budget"]["segments"]>[number];
  type RSeg = NonNullable<(typeof real)[number]["realized"]["segments"]>[number];
  const bSeg = (s: BSeg): Cells => [s.budgetAmountUsd, s.budgetQtyTons, s.netPlUsd];
  const rSeg = (s: RSeg): Cells => [s.qtyTons, s.revenueUsd, s.plUsd, s.fixCostUsd, s.ebitdaUsd, s.netPlUsd];
  const bHead = [t("eo.b.revenue"), t("eo.b.qty"), t("eo.b.pl")];
  const rHead = [t("eo.b.qty"), t("eo.b.revenue"), t("eo.b.realizedPl"), t("eo.b.fix"), "EBITDA", t("eo.b.net")];
  const toggle = (id: string) => setOpenRow((cur) => (cur === id ? null : id));
  const extras = viewExtrasUsed([...budget.map((p) => p.budget.segments), ...real.map((p) => p.realized.segments)], groups);

  const copy = async () => {
    const line = (label: string, cells: Cells) => [label, ...cells.map((v) => (v == null ? "" : Math.round(v)))].join("\t");
    const text = [
      [t("dash.pnl.tabBudget"), ...bHead].join("\t"),
      ...budget.map((p) => line(p.monthLabel, bCells(p))),
      "",
      [t("dash.pnl.tabRealized"), ...rHead].join("\t"),
      ...real.map((p) => line(p.monthLabel, rCells(p))),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
    }
  };

  const table = (kind: "b" | "r", head: string[], rows: { p: Point; cells: Cells; segs: { name: string; cells: Cells }[] | null }[]) => (
    <div className="eo-tw">
      <table className="eo-table">
        <thead>
          <tr>
            <th>{t("dash.rpl.month")}</th>
            {head.map((h) => <th key={h}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ p, cells, segs }) => {
            const id = `${kind}:${p.monthKey}`;
            return (
              <MonthRows
                key={id}
                id={id}
                label={p.monthLabel}
                cells={cells}
                segments={segs}
                open={openRow === id}
                focus={kind === "b" && month === p.monthKey}
                onToggle={() => toggle(id)}
                empty={t("eo.b.noSeg")}
              />
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td>{t("dash.rpl.total")}</td>
            {sumOf(rows.map((r) => r.cells)).map((v, k) => <td key={k} className={v < 0 ? "eo-neg" : undefined}>{num(v)}</td>)}
          </tr>
        </tfoot>
      </table>
    </div>
  );

  return (
    <EoSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t("dash.monthly.title")}
      subtitle={vm.fyShortLabel}
      size="xl"
      actions={
        <>
          {statement && (
            <div className="eo-seg" role="tablist" aria-label={t("dash.pnl.view.aria")}>
              {(["list", "statement"] as const).map((v) => (
                <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)}>
                  {t(`dash.pnl.view.${v}`)}
                </button>
              ))}
            </div>
          )}
          { }
          <button type="button" className="eo-ghost eo-copy" data-done={copied || undefined} onClick={copy} aria-live="polite">
            <HugeiconsIcon key={copied ? "ok" : "copy"} icon={copied ? Tick02Icon : Copy01Icon} size={16} strokeWidth={2} aria-hidden="true" />
            {t(copied ? "eo.b.copied" : "dash.pnl.copy")}
          </button>
        </>
      }
    >
      <div ref={body}>
        {m.points.length === 0 ? (
          <PnlEmpty
            status={m.pnlStatus}
            fy={vm.fyShortLabel}
            jumpTo={m.pnlJumpTo}
            onJump={(fy) => vm.setFilters((f) => ({ ...f, period: "fy", fyKey: fy }))}
          />
        ) : (
          <>
            {b && variance != null ? (
              <Kpis
                items={[
                  { label: t("dash.pnl.budgetYtd"), value: m.usd(b.ytd) },
                  {
                    label: sums.usesNet ? `${t("dash.pnl.tabRealized")} · ${plLabel}` : t("dash.pnl.tabRealized"),
                    value: m.usd(b.realized),
                    tone: b.realized < 0 ? "neg" : "accent",
                  },
                  { label: t("dash.pnl.variance"), value: (variance > 0 ? "+" : "") + m.usd(variance), tone: variance < 0 ? "neg" : "pos" },
                  { label: t("dash.pnl.variancePct"), value: b.ytd > 0 ? (variance > 0 ? "+" : "") + pct(variance, b.ytd) : "—", tone: variance < 0 ? "neg" : "pos" },
                ]}
              />
            ) : (
              real.length > 0 && (
                <Kpis
                  items={[
                    { label: plLabel, value: m.usd(sums.pl), tone: sums.pl < 0 ? "neg" : "accent" },
                    { label: t("dash.pnl.revenue"), value: m.usd(sums.revenue) },
                    { label: t("dash.pnl.qty"), value: `${num(sums.qty)} t` },
                    { label: t("dash.pnl.ebitda"), value: m.usd(sums.ebitda), tone: sums.ebitda < 0 ? "neg" : undefined },
                  ]}
                />
              )
            )}
            <TyroNote insights={[...budgetDeepInsights(m.points, m.usd), m.insights.find((x) => x.id === "gap")]} />
            {view === "statement" && statement ? (
              <PnlStatementView statement={statement} />
            ) : (
              <>
                { }
                <Section title={t("dash.pnl.tabBudget")} count={budget.length || undefined} aside={b ? m.usd(b.total) : undefined} tone="plan">
                  {budget.length === 0
                    ? pending(t("dash.pnl.pendingBudgetTitle", { fy: vm.fyShortLabel }), t("dash.pnl.pendingBudget"))
                    : table("b", bHead, budget.map((p) => ({
                      p,
                      cells: bCells(p),
                      segs: p.budget.segments
                        ? buildSegTree(p.budget.segments, groups, sumBudgetSegs).map((n) => ({
                            name: n.label,
                            cells: bSeg(n.value),
                            children: n.children.map((c) => ({ name: c.label, cells: bSeg(c.value) })),
                          }))
                        : null,
                    })))}
                </Section>
                <Section title={t("dash.pnl.tabRealized")} count={real.length || undefined} aside={real.length ? m.usd(sums.pl) : undefined} tone="real">
                  {real.length === 0
                    ? pending(t("dash.pnl.pendingYearTitle", { fy: vm.fyShortLabel }), t("dash.pnl.pendingYear"))
                    : table("r", rHead, real.map((p) => ({
                    p,
                    cells: rCells(p),
                    segs: p.realized.segments
                      ? buildSegTree(p.realized.segments, groups, sumRealizedSegs).map((n) => ({
                          name: n.label,
                          cells: rSeg(n.value),
                          children: n.children.map((c) => ({ name: c.label, cells: rSeg(c.value) })),
                        }))
                      : null,
                  })))}
                </Section>
                {extras.map((x) => (
                  <Note key={x.parent}>{t("dash.pnl.viewExtras", { parent: x.parent, extras: x.extras.join(", ") })}</Note>
                ))}
              </>
            )}
          </>
        )}
      </div>
    </EoSheet>
  );
}
