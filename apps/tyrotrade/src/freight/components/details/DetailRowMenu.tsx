import * as React from "react";
import Robot01Icon from "@hugeicons/core-free-icons/Robot01Icon";
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon";
import { CellContextMenu, type ContextMenuItem } from "@/freight/components/common/CellContextMenu";
import { FixedCostCellAsk, type CellAskTarget } from "@/freight/components/fixed-costs/FixedCostCellAsk";
import { invoiceMenuItem, type InvoiceDocKind } from "@/freight/lib/invoiceAsk";
import { useLocale } from "@/hooks/useLocale";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";


const inAskLayer = (e: { target: EventTarget | null }) =>
  Boolean((e.target as HTMLElement | null)?.closest?.("[data-ask-layer]"))

const keepOpen = (e: { target: EventTarget | null; preventDefault: () => void }) => {
  if (inAskLayer(e)) e.preventDefault()
}

export const askLayerGuardProps: any = {
  onPointerDownOutside: keepOpen,
  onFocusOutside: keepOpen,
  onInteractOutside: keepOpen,
}

export interface DetailRowTarget {
  context: string;
  value: string;
  voucher?: string;
  kind?: InvoiceDocKind;
  project?: string;
  company?: string;
  x: number;
  y: number;
}

export function useDetailRowMenu() {
  const [menu, setMenu] = React.useState<DetailRowTarget | null>(null);
  const [ask, setAsk] = React.useState<CellAskTarget | null>(null);

  const open = React.useCallback(
    (e: React.MouseEvent, row: Omit<DetailRowTarget, "x" | "y">) => {
      e.preventDefault();
      e.stopPropagation();
      setMenu({ ...row, x: e.clientX, y: e.clientY });
    },
    [],
  );

  return { menu, setMenu, ask, setAsk, open };
}

export function DetailRowMenuHost({
  menu,
  setMenu,
  ask,
  setAsk,
  onSent,
}: {
  menu: DetailRowTarget | null;
  setMenu: (v: DetailRowTarget | null) => void;
  ask: CellAskTarget | null;
  setAsk: (v: CellAskTarget | null) => void;
  onSent?: () => void;
}) {
  const { t } = useLocale();
  const accent = useBrandAccent();

  const items: ContextMenuItem[] = React.useMemo(() => {
    if (!menu) return [];
    return [
      {
        key: "ask",
        label: t("fc.ask.menuAsk"),
        icon: Robot01Icon,
        accent: accent.solid,
        onSelect: () => setAsk({ label: menu.context, value: menu.value, x: menu.x, y: menu.y }),
      },
      {
        key: "copy",
        label: t("fc.ask.menuCopy"), icon: Copy01Icon,
        done: t("fc.ask.copied"),
        onSelect: () => {
          navigator.clipboard?.writeText(menu.value);
        },
      },
      ...invoiceMenuItem({
        voucher: menu.voucher,
        company: menu.company,
        project: menu.project,
        kind: menu.kind,
        t,
      }).map((item) => ({
        ...item,
        onSelect: () => {
          onSent?.();
          item.onSelect();
        },
      })),
    ];
  }, [menu, accent.solid, setAsk, t, onSent]);

  return (
    <>
      {menu && (
        <CellContextMenu x={menu.x} y={menu.y} items={items} context={menu.context} onClose={() => setMenu(null)} />
      )}
      {ask && (
        <FixedCostCellAsk
          target={ask}
          onClose={() => setAsk(null)}
          contextPrefix=""
          onSent={onSent}
        />
      )}
    </>
  );
}
