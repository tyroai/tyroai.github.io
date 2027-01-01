import * as React from "react";
import { Wheat, DollarSign, Euro } from "@/freight/icons";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { AccentIconBadge, TONE_CARGO } from "./AccentIconBadge";
import { RichTooltip } from "@/freight/components/common/RichTooltip";
import PackageIcon from "@hugeicons/core-free-icons/PackageIcon";
import { formatCompactCurrency, formatCurrency, formatNumber } from "@/freight/lib/format";
import { useProjectInvoices } from "@/freight/hooks/useProjectInvoices";
import { useLocale } from "@/hooks/useLocale";
import type { Project } from "@/freight/lib/dataverse/entities";
import { selectCommodityFigures } from "@/freight/lib/selectors/voyageFigures";

interface Props {
  project: Project;
}

export function CommoditySalesCard({ project }: Props) {
  const { t } = useLocale();
  const figures = selectCommodityFigures(project);
  const estimatedTons = figures.tons;
  const estimatedAmount = figures.amountUsd;
  const estimatedPricePerTon = figures.pricePerTon;
  const freightUnitPriceUsd = figures.freightPerTon;
  const productName = figures.productName;

  const valueCurrency =
    project.lines[0]?.currency ?? project.currency ?? "USD";

  const { invoices } = useProjectInvoices(project.projectNo);
  const invoiceItems = React.useMemo(() => {
    if (invoices.length === 0) return null;
    const map = new Map<
      string,
      { code: string; name: string; qtyKg: number }
    >();
    for (const inv of invoices) {
      const code = String(inv["mserp_itemid"] ?? "").trim();
      if (!code) continue;
      const name = String(inv["mserp_name"] ?? "").trim();
      const qty = Number(inv["mserp_qty"]);
      let entry = map.get(code);
      if (!entry) {
        entry = { code, name, qtyKg: 0 };
        map.set(code, entry);
      }
      if (!entry.name && name) entry.name = name;
      if (Number.isFinite(qty)) entry.qtyKg += qty;
    }
    return [...map.values()].sort((a, b) => b.qtyKg - a.qtyKg);
  }, [invoices]);

  const hasItems = !!invoiceItems && invoiceItems.length > 0;

  return (
    <GlassPanel tone="default" className="rounded-2xl">
      <div className="p-4">
        {
}
        <div className="flex items-start gap-2.5 mb-3">
          <AccentIconBadge size="sm" tone={TONE_CARGO}>
            <Wheat className="size-4" strokeWidth={2} />
          </AccentIconBadge>
          <div className="min-w-0 flex-1">
            <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">
              {t("proj.commodity.product")}
            </div>
            {
}
            <RichTooltip
              icon={PackageIcon}
              title={productName}
              lead={
                hasItems
                  ? `${t("proj.commodity.invoicedItems")} · ${invoiceItems.length}`
                  : undefined
              }
              side="bottom"
              align="start"
              width={340}
              delayDuration={200}
              body={
                hasItems ? (
                  <div className="space-y-1.5 border-t border-background/[0.12] px-4 py-3">
                    {invoiceItems.slice(0, 8).map((item) => (
                      <div
                        key={item.code}
                        className="flex items-baseline gap-2 text-[0.71875rem]"
                      >
                        <span className="w-14 shrink-0 tabular-nums text-background/55">
                          {item.code}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-medium text-background/90">
                          {item.name || "—"}
                        </span>
                        <span className="shrink-0 tabular-nums text-background/70">
                          {formatNumber(item.qtyKg / 1000, 0)} t
                        </span>
                      </div>
                    ))}
                  </div>
                ) : undefined
              }
              note={
                hasItems && invoiceItems.length > 8
                  ? `+${invoiceItems.length - 8} ${t("proj.commodity.moreItems")}`
                  : undefined
              }
            >
              <div className="line-clamp-2 cursor-default break-words text-[0.8125rem] font-semibold leading-snug">
                {productName}
              </div>
            </RichTooltip>
          </div>
        </div>

        {
}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground shrink-0">
            {t("proj.commodity.estimated")}
          </span>
          <span className="flex-1 h-px bg-border/50" aria-hidden />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <CompactStat
            label={t("proj.commodity.quantity")}
            value={`${formatNumber(estimatedTons, 0)} t`}
            title={`${formatNumber(estimatedTons, 2)} ${t("proj.commodity.tonSuffix")}`}
          />
          <CompactStat
            label={t("proj.commodity.productValue")}
            value={stripCurrencyMark(
              formatCompactCurrency(estimatedAmount, valueCurrency)
            )}
            title={formatCurrency(estimatedAmount, valueCurrency)}
            icon={<CurrencyIcon currency={valueCurrency} />}
          />
          <CompactStat
            label={t("proj.commodity.valuePerQty")}
            value={
              estimatedPricePerTon > 0
                ? `${formatNumber(estimatedPricePerTon, 0)} / t`
                : "—"
            }
            title={
              estimatedPricePerTon > 0
                ? `${formatCurrency(estimatedPricePerTon, valueCurrency)} / ${t("proj.commodity.tonSuffix")}`
                : undefined
            }
            icon={
              estimatedPricePerTon > 0 ? (
                <CurrencyIcon currency={valueCurrency} />
              ) : undefined
            }
          />
          <CompactStat
            label={t("proj.commodity.freightPerQty")}
            value={
              freightUnitPriceUsd > 0
                ? `${formatNumber(freightUnitPriceUsd, 0)} / t`
                : "—"
            }
            title={
              freightUnitPriceUsd > 0
                ? `${formatCurrency(freightUnitPriceUsd, "USD")} / ${t("proj.commodity.tonSuffix")} · ${t("proj.commodity.freightTitleSuffix")} (${figures.freightCode ?? ""})`
                : t("proj.commodity.noFreightLine")
            }
            icon={
              freightUnitPriceUsd > 0 ? (
                <CurrencyIcon currency="USD" />
              ) : undefined
            }
          />
        </div>
      </div>
    </GlassPanel>
  );
}


function CompactStat({
  label,
  value,
  title,
  icon,
}: {
  label: string;
  value: string;
  title?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div
      className="px-2 py-1.5 rounded-xl bg-card/50 border border-border/40 min-w-0"
      title={title}
    >
      {
}
      <div className="text-[0.59375rem] uppercase tracking-wide text-muted-foreground truncate">
        {label}
      </div>
      <div className="flex items-center gap-1 mt-0.5 min-w-0">
        {icon && (
          <span className="shrink-0 text-muted-foreground/80">{icon}</span>
        )}
        <span className="text-[0.78125rem] font-semibold tabular-nums truncate">
          {value}
        </span>
      </div>
    </div>
  );
}

function stripCurrencyMark(formatted: string): string {
  const match = formatted.match(/-?\d[\d.,]*(?:\s*(?:Mn|Bn|Mr\.?|B|M))?/);
  return match ? match[0].trim() : formatted;
}

function CurrencyIcon({ currency }: { currency: string }) {
  const { t } = useLocale();
  const cls = "size-3";
  switch (currency.toUpperCase()) {
    case "USD":
      return <DollarSign className={cls} strokeWidth={2.5} />;
    case "EUR":
      return <Euro className={cls} strokeWidth={2.5} />;
    case "TRY":
    case "TL":
      return (
        <span
          className="text-[0.8125rem] font-bold leading-none"
          aria-label={t("proj.commodity.turkishLira")}
        >
          ₺
        </span>
      );
    default:
      return null;
  }
}
