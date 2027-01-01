import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import ArrowExpand01Icon from "@hugeicons/core-free-icons/ArrowExpand01Icon";
import ArrowShrink01Icon from "@hugeicons/core-free-icons/ArrowShrink01Icon";
import Layers01Icon from "@hugeicons/core-free-icons/Layers01Icon";
import RotateLeft01Icon from "@hugeicons/core-free-icons/RotateLeft01Icon";
import { usePjsLocale } from "./strings";

export function CardHead({
  count,
  phone,
  grouped,
  onGrouped,
  allClosed,
  onCollapseAll,
  customOrder,
  onResetOrder,
}: {
  count: string;
  phone: boolean;
  grouped: boolean;
  onGrouped: (on: boolean) => void;
  allClosed: boolean;
  onCollapseAll: () => void;
  customOrder: boolean;
  onResetOrder: () => void;
}) {
  const { t } = usePjsLocale();
  const btn = (icon: IconSvgElement, label: string, onClick: () => void, pressed?: boolean) => (
    <button
      type="button"
      className="evo-btn"
      data-icon={phone ? "" : undefined}
      aria-pressed={pressed}
      aria-label={phone ? label : undefined}
      title={phone ? label : undefined}
      onClick={onClick}
    >
      <HugeiconsIcon icon={icon} size={phone ? 16 : 14} strokeWidth={1.8} />
      {!phone && label}
    </button>
  );
  return (
    <div className="pjs-cardhead">
      <span>{count}</span>
      <span className="keys">
        {t("pjs.keys")} <kbd className="pjs-kbd">↑</kbd>
        <kbd className="pjs-kbd">↓</kbd>
      </span>
      <div className="pjs-acts">
        {customOrder && btn(RotateLeft01Icon, t("fc.col.reset"), onResetOrder)}
        {btn(Layers01Icon, t("pjs.groupBySegment"), () => onGrouped(!grouped), grouped)}
        {grouped &&
          btn(
            allClosed ? ArrowExpand01Icon : ArrowShrink01Icon,
            t(allClosed ? "pjs.expandAll" : "pjs.collapseAll"),
            onCollapseAll,
          )}
      </div>
    </div>
  );
}
