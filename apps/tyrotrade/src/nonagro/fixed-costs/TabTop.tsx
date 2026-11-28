import type { BudgetStats } from "@/freight/components/fixed-costs/BudgetTab";
import type { FixedCostRow } from "@/freight/lib/dataverse/fixedCosts";
import { formatCompactCurrency, formatCurrency, formatNumber } from "@/freight/lib/format";
import { topCompanyShare } from "./model";
import { useEfcLocale } from "./strings";

interface Mini {
  label: string;
  value: string;
  of?: string;
  sub?: string;
}

/**
 * Sekmenin özet kartı: tempo şeridiyle aynı kabuk ve aynı ızgara (solda manşet rakam, çubuk ve
 * açıklama; sağda dört küçük gösterge). Sekme değişince kartın yeri, boyu ve hizası değişmez;
 * yalnız içindeki rakamlar değişir.
 */
function StatCard({
  label,
  value,
  of,
  slot,
  fraction,
  legend,
  minis,
}: {
  label: string;
  value: string;
  of?: string;
  /** Çubuğun üstündeki küçük satır (tempo şeridindeki "bugün" etiketinin yeri). */
  slot?: string;
  /** Çubuğun dolu payı, 0-1; `null` ise ölçülecek bir pay yok, zemin taralı çizilir. */
  fraction: number | null;
  legend: { k: "actual" | "left"; label: string; value: string }[];
  minis: Mini[];
}) {
  return (
    <section className="efc-card efc-pace">
      <div>
        <div className="efc-subline">{label}</div>
        <div className="efc-big efc-num" data-plain="">
          {value} {of && <small>{of}</small>}
        </div>
        <div className="efc-track">
          {slot && <span className="efc-load-now">{slot}</span>}
          <div className="efc-bar" data-none={fraction === null || undefined} aria-hidden="true">
            {fraction !== null && <i className="efc-bar-act" style={{ width: `${Math.min(1, Math.max(0, fraction)) * 100}%` }} />}
          </div>
        </div>
        <div className="efc-legend">
          {legend.map((item) => (
            <span key={item.label}>
              <i data-k={item.k} />
              {item.label} <b className="efc-num">{item.value}</b>
            </span>
          ))}
        </div>
      </div>
      <dl className="efc-mini">
        {minis.map((mini) => (
          <div key={mini.label}>
            <dt className="efc-k">{mini.label}</dt>
            <dd className="efc-v efc-num">
              {mini.value} {mini.of && <small>{mini.of}</small>}
            </dd>
            {mini.sub && <dd className="efc-k">{mini.sub}</dd>}
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Bütçe ve Planlanan sekmesinin özeti; rakamlar sayfanın hesapladığı `BudgetStats`ten gelir. */
export function EfcBudgetTop({
  stats,
  rowCount,
  centerTotal,
  planned,
}: {
  stats: BudgetStats;
  rowCount: number;
  centerTotal: number;
  planned?: boolean;
}) {
  const { t } = useEfcLocale();
  const ns = planned ? "fc.planned.stat" : "fc.budget.stat";
  return (
    <StatCard
      label={t(`${ns}.total`)}
      value={formatCurrency(stats.total)}
      of={stats.annual ? t("efc.pace.of", { budget: formatCompactCurrency(stats.annual) }) : undefined}
      slot={stats.topCenter ? t("fc.budget.stat.topBudget", { name: stats.topCenter }) : undefined}
      fraction={stats.annual ? stats.total / stats.annual : null}
      legend={[
        { k: "actual", label: t(`${ns}.total`), value: formatCurrency(stats.total) },
        { k: "left", label: t(`${ns}.annual.label`), value: stats.annual ? formatCompactCurrency(stats.annual) : "—" },
      ]}
      minis={[
        { label: t(`${ns}.rows`), value: formatNumber(rowCount) },
        { label: t("efc.stat.categories"), value: formatNumber(stats.categories) },
        { label: t("fc.budget.stat.centers"), value: formatNumber(stats.centers), of: t("efc.mini.of", { n: formatNumber(centerTotal) }) },
        {
          label: t("fc.budget.stat.months"),
          value: formatNumber(stats.months),
          sub: stats.months ? `${t("fc.budget.stat.perMonth.label")} ${formatCompactCurrency(stats.total / stats.months)}` : " ",
        },
      ]}
    />
  );
}

export interface ActualStats {
  total: number;
  companies: number;
  vouchers: number;
  accounts: number;
  avgPerRow: number;
}

/** Gerçekleşen sekmesinin özeti; çubuk en çok harcayan şirketin toplamdaki payını gösterir. */
export function EfcActualTop({
  stats,
  rows,
  companyTotal,
}: {
  stats: ActualStats;
  rows: readonly FixedCostRow[];
  companyTotal: number;
}) {
  const { t } = useEfcLocale();
  const top = topCompanyShare(rows);
  return (
    <StatCard
      label={t("fc.stat.total")}
      value={formatCurrency(stats.total)}
      slot={top ? t("fc.stat.topSpender", { name: top.name }) : undefined}
      fraction={top ? top.share : null}
      legend={
        top
          ? [
              { k: "actual", label: top.name, value: formatCurrency(top.amount) },
              { k: "left", label: t("efc.stat.others"), value: formatCurrency(stats.total - top.amount) },
            ]
          : []
      }
      minis={[
        { label: t("fc.stat.vouchers"), value: formatNumber(stats.vouchers) },
        { label: t("efc.stat.accounts"), value: formatNumber(stats.accounts) },
        { label: t("fc.stat.companies"), value: formatNumber(stats.companies), of: t("efc.mini.of", { n: formatNumber(companyTotal) }) },
        {
          label: t("fc.stat.rows"),
          value: formatNumber(rows.length),
          sub: rows.length ? `${t("fc.stat.avgPerRow.label")} ${formatCurrency(stats.avgPerRow)}` : " ",
        },
      ]}
    />
  );
}
