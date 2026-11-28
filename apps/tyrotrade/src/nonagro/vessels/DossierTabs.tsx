import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import type { ProjectRealizedPnl } from "@/freight/hooks/useProjectRealizedPnl";
import { formatDate } from "@/freight/lib/format";
import { pressable } from "./act";
import { dayY, tons, usd, usdM, useMargin, usePct } from "./fmt";
import type { MoneySheet } from "./MoneySheets";
import type { Voyage } from "./model";
import { useEvoLocale } from "./strings";

type Tab = "money" | "cargo" | "parties" | "notes";
const TABS: readonly Tab[] = ["money", "cargo", "parties", "notes"];

/** Tahmini ile gerçekleşen yan yana: iki çubuk aynı ölçekte, sağda tutar. */
function Compare({ rows }: { rows: { label: string; value: string; exact?: string; width: number; tone: string; muted?: boolean }[] }) {
  return (
    <div className="evo-cmp">
      {rows.map((r) => (
        <div key={r.label} className="l" title={r.exact ? `${r.label}: ${r.exact}` : undefined}>
          <span className="evo-mut">{r.label}</span>
          <div className="evo-prog" aria-hidden="true">
            <i style={{ width: `${Math.max(0, Math.min(100, r.width))}%`, background: r.tone }} />
          </div>
          <span className={`num ${r.muted ? "evo-mut" : ""}`}>{r.value}</span>
        </div>
      ))}
    </div>
  );
}

function Grid({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="evo-grid3">
      {items.map(([a, b]) => (
        <div key={a}>
          <dt>{a}</dt>
          <dd className="num" title={typeof b === "string" ? b : undefined}>
            {b}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Kutu başlığının sonundaki "döküm açılır" işareti. */
function Go() {
  return <HugeiconsIcon className="evo-go" icon={ArrowRight01Icon} size={15} strokeWidth={2} aria-hidden="true" />;
}

/**
 * Dört sekme: Para · Yük · Taraflar · Notlar. Sefer Takibi'ndeki beş kartın bütün alanları burada;
 * Para'daki iki kutu, Sefer Takibi'ndeki kartlar gibi, dökümünü açar (`onSheet`).
 */
export function DossierTabs({ v, real, onSheet }: { v: Voyage; real: ProjectRealizedPnl; onSheet: (s: MoneySheet) => void }) {
  const { t } = useEvoLocale();
  const pct = usePct();
  const margin = useMargin();
  const [tab, setTab] = React.useState<Tab>("money");
  const ids = React.useId();
  const p = v.project;
  const vp = p.vesselPlan;
  const est = v.est;
  const ce = p.costEstimate;

  const expPct = est.expenseUsd > 0 ? (real.expenseUsd / est.expenseUsd) * 100 : 0;
  const under = real.expenseUsd <= est.expenseUsd;
  const plMax = Math.max(Math.abs(est.pl), Math.abs(real.pl), 1);
  const loading = real.fetching && !real.any ? t("evo.det.loading") : null;

  const panel: Record<Tab, React.ReactNode> = {
    money: (
      <>
        <div className="evo-duo">
          <div className="evo-box" {...pressable(() => onSheet("expense"), t("evo.m.expOpen"))}>
            <h3>
              {t("evo.m.expenses")}
              <span>{loading ?? (real.expenseCount ? t("evo.m.expSub", { pct: pct(expPct), n: real.expenseCount }) : t("evo.m.expNone"))}</span>
              <Go />
            </h3>
            <Compare
              rows={[
                { label: t("evo.m.estimated"), value: usdM(est.expenseUsd), exact: usd(est.expenseUsd), width: 100, tone: "var(--evo-fill2)" },
                {
                  label: t("evo.m.realized"),
                  value: real.expenseCount ? usdM(real.expenseUsd) : "—",
                  exact: real.expenseCount ? usd(real.expenseUsd) : undefined,
                  width: Math.min(100, expPct),
                  tone: under ? "var(--evo-accent)" : "var(--evo-neg)",
                  muted: !real.expenseCount,
                },
              ]}
            />
            {real.expenseCount > 0 && est.expenseUsd > 0 && (
              <p className={`evo-verdict ${under ? "evo-pos" : "evo-neg"}`}>
                {t(under ? "evo.m.under" : "evo.m.over", { usd: usdM(Math.abs(est.expenseUsd - real.expenseUsd)) })}
              </p>
            )}
          </div>
          <div className="evo-box" {...pressable(() => onSheet("pl"), t("evo.det.plOpen"))}>
            <h3>
              {t("evo.m.pl")}
              <span>
                {[est.margin !== null ? margin(est.margin) : null, real.any && real.margin !== null ? margin(real.margin) : null]
                  .filter(Boolean)
                  .join(" → ")}
              </span>
              <Go />
            </h3>
            <Compare
              rows={[
                {
                  label: t("evo.m.estimated"),
                  value: usdM(est.pl),
                  exact: usd(est.pl),
                  width: (Math.abs(est.pl) / plMax) * 100,
                  tone: est.pl < 0 ? "var(--evo-neg)" : "var(--evo-faint)",
                },
                {
                  label: t("evo.m.realized"),
                  value: real.any ? usdM(real.pl) : (loading ?? "—"),
                  exact: real.any ? usd(real.pl) : undefined,
                  width: real.any ? (Math.abs(real.pl) / plMax) * 100 : 0,
                  tone: real.pl < 0 ? "var(--evo-neg)" : "var(--evo-accent)",
                  muted: !real.any,
                },
              ]}
            />
            {real.any && (
              <p className={`evo-verdict ${real.pl >= est.pl ? "evo-pos" : "evo-neg"}`}>
                {t(real.pl >= est.pl ? "evo.m.above" : "evo.m.below", { usd: usdM(Math.abs(real.pl - est.pl)) })}
              </p>
            )}
          </div>
        </div>
        <Grid
          items={[
            [t("evo.m.freight"), ce ? usdM(ce.freightUsd) : "—"],
            [t("evo.m.insurance"), ce ? usdM(ce.insuranceUsd) : "—"],
            [t("evo.m.duties"), ce ? usdM(ce.dutiesUsd) : "—"],
            [t("evo.m.other"), ce ? usdM(ce.otherUsd) : "—"],
            [t("evo.m.payStatus"), v.payment.status ?? (v.payment.raw || "—")],
            [t("evo.m.balance"), v.payment.balance != null ? usd(v.payment.balance) : "—"],
          ]}
        />
      </>
    ),
    cargo: (
      <Grid
        items={[
          [t("evo.c.commodity"), v.cargo.productName],
          [t("evo.det.qty"), `${tons(v.cargo.tons)} t`],
          [t("evo.c.productValue"), usdM(v.cargo.amountUsd)],
          [t("evo.c.valueQty"), v.cargo.pricePerTon ? t("evo.det.perTon", { v: usd(v.cargo.pricePerTon) }) : "—"],
          [t("evo.c.freightQty"), v.cargo.freightPerTon ? t("evo.det.perTon", { v: usd(v.cargo.freightPerTon) }) : "—"],
          [t("evo.c.segment"), v.segment || "—"],
        ]}
      />
    ),
    parties: (
      <Grid
        items={[
          [t("evo.p.supplier"), vp?.supplier || "—"],
          [t("evo.p.buyer"), vp?.buyer || "—"],
          [t("evo.p.trader"), p.traderNo || "—"],
          [t("evo.p.group"), p.projectGroup || "—"],
          [t("evo.p.company"), vp?.companyId || "—"],
          [t("evo.p.delivery"), vp?.deliveryTerm ?? p.incoterm ?? "—"],
          [t("evo.p.payment"), [vp?.paymentTerm, vp?.paymentSchedule].filter(Boolean).join(" – ") || "—"],
          [t("evo.p.projDate"), formatDate(p.projectDate)],
          [t("evo.p.opDate"), formatDate(p.operationPeriod)],
        ]}
      />
    ),
    notes: (
      <dl className="evo-notes">
        {(
          [
            [t("evo.n.operation"), vp?.operationStatus],
            [t("evo.n.important"), vp?.description],
            [t("evo.n.demLoading"), vp?.demurrage?.loadingDescription],
            [t("evo.n.demDischarge"), vp?.demurrage?.dischargeDescription],
            [t("evo.m.docDate"), v.payment.docDate ? dayY(v.payment.docDate) : null],
            [t("evo.n.title"), v.title],
          ] as [string, string | null | undefined][]
        )
          .filter((x) => x[1])
          .map(([a, b]) => (
            <div key={a} className="evo-note-row">
              <dt>{a}</dt>
              <dd>{b}</dd>
            </div>
          ))}
      </dl>
    ),
  };

  return (
    <div>
      <div className="evo-tabs" role="tablist" aria-label={t("evo.tab.aria")}>
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`${ids}-${id}`}
            aria-selected={tab === id}
            aria-controls={`${ids}-p`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              const next = TABS[(TABS.indexOf(tab) + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
              setTab(next);
              document.getElementById(`${ids}-${next}`)?.focus();
            }}
          >
            {t(`evo.tab.${id}`)}
          </button>
        ))}
      </div>
      <div className="evo-tabp" role="tabpanel" id={`${ids}-p`} aria-labelledby={`${ids}-${tab}`}>
        {panel[tab]}
      </div>
    </div>
  );
}
