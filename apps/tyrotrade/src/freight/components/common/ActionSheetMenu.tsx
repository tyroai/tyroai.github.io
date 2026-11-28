import { HugeiconsIcon } from "@hugeicons/react";
import type * as React from "react";
import { BottomSheet as BottomSheetJs } from "@/components/common/BottomSheet";
import { useLocale } from "@/hooks/useLocale";
import type { ContextMenuItem } from "./CellContextMenu";

// BottomSheet JS; TS her prop'u zorunlu sanıyor, kullandığımız kadarını tanımla.
const BottomSheet = BottomSheetJs as unknown as React.FC<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
}>;

/**
 * Sağ tık menüsünün telefondaki hâli: alttan açılan işlem listesi (iOS eylem sayfası).
 * Parmağın ucunda yüzen küçük menü dar ekranda satırların üstüne biniyor, yarı saydam
 * zemini arkadaki yazıyla karışıyordu. Burada her satır 48 px, ikonlar tek dilde, zemin opak.
 */
export function ActionSheetMenu({
  context,
  items,
  onSelect,
  onClose,
}: {
  context?: string;
  items: ContextMenuItem[];
  onSelect: (item: ContextMenuItem) => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  return (
    <BottomSheet open onOpenChange={(o) => !o && onClose()} title={t("fc.ask.menuTitle")}>
      {context && (
        <p className="line-clamp-2 pb-2 text-[0.8125rem] leading-snug text-muted-foreground [overflow-wrap:anywhere]">
          {context}
        </p>
      )}
      <ul className="-mx-2 flex flex-col pb-1" data-ask-layer="">
        {items.map((item) => (
          <li key={item.key}>
            {item.separatorBefore && <div role="separator" className="mx-3 my-1 h-px bg-border/70" />}
            <button
              type="button"
              data-press="none"
              onClick={() => onSelect(item)}
              className="flex min-h-12 w-full items-center gap-3 rounded-xl px-2 text-left text-[0.9375rem] font-medium text-foreground transition-colors active:bg-foreground/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <span
                aria-hidden
                className="grid size-8 shrink-0 place-items-center rounded-lg bg-foreground/[0.06] text-foreground/75"
                style={item.accent ? { background: item.accent, color: "var(--background)" } : undefined}
              >
                <HugeiconsIcon icon={item.icon} size={16} strokeWidth={1.9} />
              </span>
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </BottomSheet>
  );
}
