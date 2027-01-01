import * as React from "react";
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon";
import { FixedCostCellAsk, type CellAskTarget } from "@/freight/components/fixed-costs/FixedCostCellAsk";
import { CellContextMenuHost } from "@/freight/components/fixed-costs/FixedCostsTable";
import { invoiceMenuItem } from "@/freight/lib/invoiceAsk";
import type { CellColumn } from "./cells";
import { useEfcLocale } from "./strings";

export function CellMenu({
  scrollerRef,
  columns,
  filterable,
  onFilterByValue,
  onOpenInActual,
  contextKey,
}: {
  scrollerRef: React.RefObject<HTMLDivElement | null>;
  columns: readonly CellColumn[];
  filterable: ReadonlySet<string>;
  onFilterByValue?: (field: string, value: string) => void;
  onOpenInActual?: (costCenter: string) => void;
  contextKey: string;
}) {
  const { t } = useEfcLocale();
  const [ask, setAsk] = React.useState<CellAskTarget | null>(null);
  return (
    <>
      <CellContextMenuHost
        scrollerRef={scrollerRef}
        columns={columns}
        onAsk={setAsk}
        onFilterByValue={onFilterByValue}
        filterableFields={filterable}
        extraItems={(ctx) => [
          ...invoiceMenuItem({ voucher: ctx.voucher, company: ctx.company, t }),
          ...(onOpenInActual && ctx.costCenter
            ? [
                {
                  key: "openActual",
                  label: t("fc.pnl.openInActual"),
                  icon: ArrowUpRight01Icon,
                  separatorBefore: true,
                  onSelect: () => onOpenInActual(ctx.costCenter as string),
                },
              ]
            : []),
        ]}
      />
      {ask && <FixedCostCellAsk target={ask} contextPrefix={t(contextKey)} onClose={() => setAsk(null)} />}
    </>
  );
}
