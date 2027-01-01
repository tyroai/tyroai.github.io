import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon";
import { fyMonthRange } from "@/freight/components/dashboard/pnlYear";
import { Icon } from "./parts";
import { useEoLocale as useLocale } from "./strings";

export type PnlStatus = "blank" | "loading" | "error" | "ready";

export function PnlEmpty({
  status,
  fy,
  jumpTo,
  onJump,
}: {
  status: PnlStatus;
  fy: string;
  jumpTo?: string | null;
  onJump?: (fy: string) => void;
}) {
  const { t, locale } = useLocale();
  if (status === "blank") return <p className="eo-sub" style={{ margin: "auto 0" }}>{t("eo.blank")}</p>;
  const title = status === "ready" ? t("dash.pnl.pendingYearTitle", { fy }) : t(`dash.pnl.${status}Title`);
  const note = status === "ready" ? t("dash.pnl.pendingYear") : t(`dash.pnl.${status}Note`);
  return (
    <div className="eo-empty" role="status">
      <Icon icon={Clock01Icon} />
      <b>{title}</b>
      <p>{note}</p>
      <span className="eo-num">{fyMonthRange(fy, locale)}</span>
      {status === "ready" && jumpTo && onJump && (
        <button
          type="button"
          className="eo-ghost"
          onClick={(e) => {
            e.stopPropagation();
            onJump(jumpTo);
          }}
        >
          {t("dash.pnl.jumpTo", { fy: jumpTo })}
          <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
