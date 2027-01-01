import { useId } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { Checkbox } from "@/components/ui/checkbox"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { useErrorLabels } from "./useErrorLabels"

/**
 * Tek hata kaydı: seçim kutusu · kişi + tür + nerede · saat. Satıra basınca ayrıntı açılır
 * (ileti, kod yığını, tarayıcı, sürüm) ve "Yetkilerine bak" kişiyi Kullanıcılar'da açar.
 * Kişisel veri: `data-private` (Sunum modu).
 */
export function ErrorRow({ row, selected, onSelect, open, onToggle, onShowPerson, timeFmt }) {
  const { t } = useLocale()
  const label = useErrorLabels()
  const who = row.name || row.email || t("security.errors.unknownPerson")
  const detailId = useId()
  const where = [label.area(row.area), row.page, row.op].filter(Boolean).join(" · ")
  return (
    <li data-private className="flex items-start gap-3 px-4 py-3">
      <Checkbox
        checked={selected}
        onCheckedChange={(v) => onSelect(row.id, v === true)}
        aria-label={t("security.errors.select", { name: who })}
        className="mt-1 pointer-coarse:after:-inset-x-3.5 pointer-coarse:after:-inset-y-3.5"
      />
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onToggle(row.id)}
          aria-expanded={open}
          aria-controls={detailId}
          className="flex w-full min-w-0 items-start gap-3 rounded-tile text-start pointer-coarse:min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-body font-medium [overflow-wrap:anywhere]">{who}</span>
              <span className="rounded-full bg-foreground/[0.06] px-2 py-0.5 text-footnote text-foreground/80">
                {label.kind(row.kind)}
                {row.status ? ` · ${row.status}` : ""}
              </span>
            </span>
            <span className="mt-0.5 block text-footnote text-muted-foreground [overflow-wrap:anywhere]">
              {where}
            </span>
            {row.message && !open ? (
              <span className="mt-0.5 block truncate text-footnote text-muted-foreground">
                {row.message}
              </span>
            ) : null}
          </span>
          <span className="flex shrink-0 items-center gap-1 text-footnote tabular-nums text-muted-foreground">
            {row.at ? timeFmt.format(new Date(row.at)) : ""}
            <HugeiconsIcon
              icon={ArrowDown01Icon}
              aria-hidden="true"
              className={cn("size-4 transition-transform", !open && "-rotate-90 rtl:rotate-90")}
              strokeWidth={2}
            />
          </span>
        </button>
        {open ? (
          <div id={detailId} className="mt-2.5 space-y-2">
            {row.email ? <p className="text-footnote text-muted-foreground">{row.email}</p> : null}
            {row.message ? (
              <p className="whitespace-pre-wrap break-words text-callout">{row.message}</p>
            ) : null}
            {row.detail ? (
              <pre className="max-h-48 overflow-auto rounded-xl bg-muted/50 px-3 py-2 text-footnote whitespace-pre-wrap break-words dark:bg-white/[0.04]">
                {row.detail}
              </pre>
            ) : null}
            <p className="text-footnote text-muted-foreground">
              {[row.browser, row.build && t("security.errors.build", { v: row.build })]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {row.email ? (
              <ActionButton tone="soft" size="inline" onClick={() => onShowPerson(row.email)}>
                {t("security.errors.showPerson")}
              </ActionButton>
            ) : null}
          </div>
        ) : null}
      </div>
    </li>
  )
}
