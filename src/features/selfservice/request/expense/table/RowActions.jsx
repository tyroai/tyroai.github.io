import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon"
import Delete02Icon from "@hugeicons/core-free-icons/Delete02Icon"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { ActionTip } from "../../field/ActionTip"

// Üç düğme eşit boy (32 px, dokunmatikte 44): tabloda yer varsa simgenin sağında adı yazılı
// (`grid.css` › .xg-act-text, kap sorgusu); yoksa yalnız simge, adı balonda.
const BTN =
  "relative inline-flex h-[max(2rem,28px)] min-w-[max(2rem,28px)] shrink-0 items-center justify-center gap-1.5 rounded-lg px-1.5 text-[0.75rem] font-medium text-foreground/70 transition hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:pointer-events-none disabled:opacity-35 pointer-coarse:h-11 pointer-coarse:min-w-11 [&_svg]:size-4 [&_svg]:shrink-0"

function Label({ children }) {
  return (
    <span aria-hidden="true" className="xg-act-text">
      {children}
    </span>
  )
}

// Kopyala ve sil fareyle yalnız satırın üstündeyken ya da satır yazılırken görünür (yirmi kalemde
// kırk simge gürültü olur); dokunmatikte hep görünür. Sekmeyle gelince satır odakta: görünür.
const REVEAL =
  "xg-acts flex items-center gap-0.5 transition-opacity duration-150 pointer-fine:opacity-0 pointer-fine:group-hover/row:opacity-100 pointer-fine:group-focus-within/row:opacity-100 pointer-fine:group-data-[active]/row:opacity-100"

/**
 * Kalemin eylemleri: "⌄ Detaylar" (Ayrıntı: dolu alan sayısı ya da hata rozetiyle), kopyala, sil.
 * Yeni kalem tablonun altındaki "Kalem ekle"de (satırda ayrıca "+" yok). Kopyala ve sil fareyle
 * yalnız satır üstündeyken ya da yazılırken görünür. Ayrıntıda hatalı alan varsa
 * düğme bunu ekran okuyucuya da söyler (`bad`). Sil anında olur, geri alma alt şeritte. Her ikonun
 * üstünde adı balonla (`ActionTip`).
 */
export function RowActions({
  n,
  base,
  open,
  badge,
  bad,
  canAdd,
  canRemove,
  onDetails,
  onCopy,
  onRemove,
}) {
  const { t } = useLocale()
  return (
    <div className="xg-acts flex h-10 items-center justify-end gap-0.5 pointer-coarse:h-11">
      <div className="me-0.5 flex items-center">
        <ActionTip label={t("selfService.form.detailsFor", { n })}>
          <button
            type="button"
            data-action="details"
            onClick={onDetails}
            aria-expanded={open}
            aria-controls={open ? `${base}-details` : undefined}
            aria-label={t("selfService.form.detailsFor", { n })}
            aria-describedby={bad ? `${base}-details-error` : undefined}
            className={cn(
              BTN,
              "gap-1 pe-2 ps-1.5 text-foreground/80",
              open && "bg-foreground/[0.06] text-foreground",
              bad && "text-danger-ink",
            )}
          >
            <HugeiconsIcon
              icon={ArrowDown01Icon}
              aria-hidden="true"
              strokeWidth={2}
              className={cn("transition-transform duration-200", open && "rotate-180")}
            />
            {/* Ayrıntı'nın adı hep yazılı: satırın tek açılır düğmesi, simgesi tek başına belirsiz. */}
            <span aria-hidden="true">{t("selfService.expense.grid.act.details")}</span>
            {(badge > 0 || bad) && (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute -end-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[0.6875rem] font-semibold leading-none tabular-nums ring-2 ring-card",
                  bad
                    ? "bg-danger text-white dark:text-background"
                    : "bg-brand-fill-deep text-brand-on-brand",
                )}
              >
                {bad ? "!" : badge}
              </span>
            )}
            {bad && (
              <span id={`${base}-details-error`} className="sr-only">
                {t("selfService.expense.grid.detailsError")}
              </span>
            )}
          </button>
        </ActionTip>
      </div>
      <div className={REVEAL}>
        <ActionTip label={t("selfService.form.rowCopy", { n })}>
          <button
            type="button"
            data-action="copy"
            disabled={!canAdd}
            onClick={onCopy}
            aria-label={t("selfService.form.rowCopy", { n })}
            className={BTN}
          >
            <HugeiconsIcon icon={Copy01Icon} aria-hidden="true" strokeWidth={1.8} />
            <Label>{t("selfService.expense.grid.act.copy")}</Label>
          </button>
        </ActionTip>
        <ActionTip label={t("selfService.form.rowRemove", { n })}>
          <button
            type="button"
            data-action="remove"
            disabled={!canRemove}
            onClick={onRemove}
            aria-label={t("selfService.form.rowRemove", { n })}
            className={cn(BTN, "hover:bg-danger/10 hover:text-danger-ink")}
          >
            <HugeiconsIcon icon={Delete02Icon} aria-hidden="true" strokeWidth={1.8} />
            <Label>{t("selfService.expense.grid.act.remove")}</Label>
          </button>
        </ActionTip>
      </div>
    </div>
  )
}
