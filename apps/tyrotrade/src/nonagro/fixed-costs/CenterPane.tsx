import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon";
import { categoryLabel } from "@/freight/data/expenseCategoryLabels";
import { formatCurrency, formatNumber } from "@/freight/lib/format";
import type { PnlCenterNode } from "@/freight/lib/selectors/fixedCostsPnl";
import type { BudgetWindow } from "@/freight/lib/dataverse/budgetCosts";
import { getNumberLocale } from "@/lib/numberLocale";
import { accountLines, centerFeed, statusOf, visibleRows } from "./model";
import { CenterCode, Signed, StatusTag, TyroSay, UsageBar } from "./parts";
import { SpendChart } from "./SpendChart";
import { useEfcLocale } from "./strings";
import { PlanList } from "./PlanList";
import { TxList } from "./TxList";
import { CellMenu } from "./CellMenu";
import { PNL_FILTERABLE, TX_COLUMNS } from "./cells";

const FEED_LIMIT = 8;

export function CenterPane({
  center,
  win,
  todayIso,
  scale,
  onOpenInActual,
  onFilterByValue,
}: {
  center: PnlCenterNode;
  win: BudgetWindow;
  todayIso: string;
  scale: number;
  onOpenInActual?: (costCenter: string) => void;
  onFilterByValue?: (field: string, value: string) => void;
}) {
  const { t } = useEfcLocale();
  const [open, setOpen] = React.useState<ReadonlySet<string>>(() => new Set());
  const flip = (key: string) => (prev: ReadonlySet<string>) => {
    const next = new Set(prev);
    if (!next.delete(key)) next.add(key);
    return next;
  };
  const box = React.useRef<HTMLDivElement>(null);
  const status = statusOf(center, center.hasActual);
  const over = center.varianceUsd < 0;
  const dateFmt = new Intl.DateTimeFormat(getNumberLocale(), { day: "2-digit", month: "2-digit", year: "numeric" });
  const dayFmt = new Intl.DateTimeFormat(getNumberLocale(), { day: "numeric", month: "short" });
  const local = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00`);

  const head = (
    <div className="efc-pane-head">
      <CenterCode name={center.costCenter} />
      <h2>{center.costCenter}</h2>
      <StatusTag amounts={center} hasActivity={center.hasActual} />
      {onOpenInActual && center.hasActual && (
        <button type="button" className="efc-btn" onClick={() => onOpenInActual(center.costCenter)}>
          <HugeiconsIcon icon={ArrowUpRight01Icon} size={15} strokeWidth={2} />
          {t("fc.pnl.openInActual")}
        </button>
      )}
    </div>
  );

  if (status === "idle") {
    return (
      <div>
        {head}
        <div className="efc-empty">
          {t("efc.c.idle", { from: dateFmt.format(local(win.from)), to: dateFmt.format(local(win.to)) })}
        </div>
      </div>
    );
  }

  const feed = centerFeed(center);
  return (
    <div ref={box}>
      <CellMenu
        scrollerRef={box}
        columns={TX_COLUMNS}
        filterable={PNL_FILTERABLE}
        onFilterByValue={onFilterByValue}
        onOpenInActual={onOpenInActual}
        contextKey="fc.tab.pnl"
      />
      {head}
      <dl className="efc-kpis">
        <div>
          <dt className="efc-k">{t(win.singleMonth ? "fc.pnl.col.budgetMonth" : "fc.pnl.col.budgetPeriod")}</dt>
          <dd className="efc-v efc-num">{center.hasBudget ? formatCurrency(center.periodBudgetUsd) : "—"}</dd>
        </div>
        <div>
          <dt className="efc-k">{t("fc.pnl.col.projected")}</dt>
          <dd className="efc-v efc-num">{formatCurrency(center.projectedUsd)}</dd>
        </div>
        <div>
          <dt className="efc-k">{t("fc.pnl.col.actual")}</dt>
          <dd className="efc-v efc-num">{formatCurrency(center.actualUsd)}</dd>
        </div>
        <div>
          <dt className="efc-k">{t(over ? "efc.c.overBy" : "efc.c.left")}</dt>
          <dd className={`efc-v efc-num ${over ? "efc-neg" : "efc-pos"}`}>{formatCurrency(Math.abs(center.varianceUsd))}</dd>
        </div>
      </dl>

      <section className="efc-sec">
        <h3>{t("efc.c.chart")}</h3>
        <SpendChart center={center} win={win} todayIso={todayIso} />
      </section>

      {status === "nobudget" && (
        <section className="efc-sec">
          <TyroSay>
            <b>{t("efc.c.noBudgetTitle")}.</b>{" "}
            {t("efc.c.noBudgetBody", { amount: formatCurrency(center.actualUsd + center.projectedUsd) })}
          </TyroSay>
        </section>
      )}

      {center.categories.length > 0 && (
        <section className="efc-sec">
          <h3>{t("efc.c.categories")}</h3>
          {center.categories.map((cat) => {
            const accounts = accountLines(visibleRows(cat));
            const expanded = open.has(cat.key);
            const canOpen = accounts.length > 0 || cat.planRows.length > 0;
            const row = (
              <>
                <span className="efc-chev">
                  {canOpen && <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />}
                </span>
                <b>{categoryLabel(cat.category)}</b>
                <UsageBar amounts={cat} scale={scale} />
                <span className="efc-num efc-mut">
                  {formatNumber(cat.actualUsd)} / {formatNumber(cat.periodBudgetUsd)}
                </span>
                <Signed value={cat.varianceUsd} />
              </>
            );
            return (
              <React.Fragment key={cat.key}>
                {canOpen ? (
                  <button
                    type="button"
                    className="efc-cat"
                    aria-expanded={expanded}
                    onClick={() => setOpen(flip(cat.key))}
                  >
                    {row}
                  </button>
                ) : (
                  <div className="efc-cat">{row}</div>
                )}
                {expanded && <PlanList rows={cat.planRows} />}
                {expanded &&
                  accounts.map((a) => {
                    const key = `${cat.key}/${a.key}`;
                    const accOpen = open.has(key);
                    return (
                      <React.Fragment key={a.key}>
                        <button type="button" className="efc-acc" aria-expanded={accOpen} onClick={() => setOpen(flip(key))}>
                          <span className="efc-chev">
                            <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />
                          </span>
                          <span>{a.name}</span>
                          <span>{t("efc.acc.tx", { n: a.count })}</span>
                          <span className="efc-num">{formatNumber(a.actualUsd)}</span>
                        </button>
                        {accOpen && <TxList rows={a.rows} costCenter={center.costCenter} />}
                      </React.Fragment>
                    );
                  })}
              </React.Fragment>
            );
          })}
        </section>
      )}

      <section className="efc-sec">
        <h3>
          {t("efc.c.tx")} <span>· {formatNumber(feed.length)}</span>
        </h3>
        {feed.length === 0 ? (
          <p className="efc-foot">{t("fc.pnl.noActual")}</p>
        ) : (
          <div className="efc-feed">
            {feed.slice(0, FEED_LIMIT).map(({ row, category }, i) => (
              <div key={`${row.voucher}-${i}`}>
                <span className="efc-num efc-mut">{dayFmt.format(local(row.invoiceDate))}</span>
                <span>
                  {row.description || row.accountName}
                  <small>
                    {categoryLabel(category)}
                    {row.party ? ` · ${row.party}` : ""}
                  </small>
                </span>
                <b className="efc-num">{formatCurrency(row.amountUsd)}</b>
              </div>
            ))}
          </div>
        )}
        {feed.length > FEED_LIMIT && (
          <p className="efc-foot" style={{ marginTop: "0.5rem" }}>
            {t("fc.pnl.linesCapped", { shown: FEED_LIMIT, total: formatNumber(feed.length) })}
          </p>
        )}
      </section>
    </div>
  );
}
