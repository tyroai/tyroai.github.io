import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { TEXT_BTN } from "./lineUi"

export function LineUndo({ n, onUndo }) {
  const { t } = useLocale()
  return (
    <p className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-foreground/[0.05] px-4 text-[0.8125rem] text-foreground/80">
      {t("selfService.expense.removed", { n })}
      <button
        type="button"
        onClick={onUndo}
        className={cn(TEXT_BTN, "text-brand-ink hover:bg-brand/[0.08]")}
      >
        {t("selfService.leave.undo")}
      </button>
    </p>
  )
}
