import type * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon";
import ArrowUp01Icon from "@hugeicons/core-free-icons/ArrowUp01Icon";
import ArrowUpDownIcon from "@hugeicons/core-free-icons/ArrowUpDownIcon";
import type { EfcSort } from "./tree";
import { useEfcLocale } from "./strings";

export function SortTh({
  field,
  sort,
  onSort,
  className,
  children,
  ...rest
}: {
  field: string;
  sort: EfcSort;
  onSort: (field: string) => void;
  className?: string;
  children: React.ReactNode;
} & { [data: `data-${string}`]: string | undefined }) {
  const { t } = useEfcLocale();
  const active = sort.field === field;
  const icon = !active ? ArrowUpDownIcon : sort.dir === "asc" ? ArrowUp01Icon : ArrowDown01Icon;
  return (
    <th scope="col" className={className} aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"} {...rest}>
      <button type="button" className="efc-sort" data-on={active || undefined} title={t("fc.col.sortHint")} onClick={() => onSort(field)}>
        <span>{children}</span>
        <HugeiconsIcon icon={icon} size={12} strokeWidth={2} aria-hidden="true" />
      </button>
    </th>
  );
}
