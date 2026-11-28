import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon"
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon"
import UserAdd01Icon from "@hugeicons/core-free-icons/UserAdd01Icon"
import Xls02Icon from "@hugeicons/core-free-icons/Xls02Icon"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { Eyebrow, RING } from "./primitives"
import { PnlImportButton } from "./pnlImport/PnlImportButton"

/**
 * Export — her sekmede, şeridin en sağında; tek Excel, iki sayfa (Kişiler + Merkezler). Paletin
 * marka tonunda yumuşak dolgu (rozetlerin `brand` tonu): gradyan + beyaz metin her palette
 * okunmuyor. SheetJS ilk basışta indiği için kısa bir "Hazırlanıyor…" hâli var; o sırada ikinci
 * basış yok sayılır.
 */
function ExportButton({ onExport }) {
  const { t } = useLocale()
  const [busy, setBusy] = useState(false)
  const run = async () => {
    if (busy) return
    setBusy(true)
    try {
      await onExport()
    } finally {
      setBusy(false)
    }
  }
  return (
    <button
      type="button"
      onClick={run}
      aria-busy={busy || undefined}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand/[0.1] px-3 text-[0.8125rem] font-semibold text-brand-ink ring-1 ring-inset ring-brand/25 transition-colors hover:bg-brand/[0.16] [@media(pointer:coarse)]:h-11",
        busy && "opacity-70",
        RING,
      )}
    >
      <HugeiconsIcon icon={Xls02Icon} className="size-4" strokeWidth={1.8} />
      {busy ? t("security.excel.busy") : t("security.excel.button")}
    </button>
  )
}

/**
 * Sayfa başı: kaş + başlık + hüküm cümlesi; sağda sessiz "Raporu kopyala", "Kişi ekle",
 * "PnL içe aktar" (yalnız tam admin) ve en sağda Export. Hüküm cümlesi göstergelerle AYNI `audit.stats` kaynağından türer (rapor kendiyle
 * çelişmesin); dipnot kısa pencerede düşer.
 */
export function PageHead({ stats, findingCount, copied, onCopy, onExport, onAdd }) {
  const { t } = useLocale()
  const verdict = t("security.verdict")
    .replace("{people}", stats.people)
    .replace("{roles}", stats.roles)
    .replace("{centers}", stats.centersTotal)
  return (
    <header className="flex shrink-0 flex-wrap items-end gap-x-6 gap-y-3">
      <div className="min-w-[min(100%,18rem)] flex-1">
        <Eyebrow>{t("security.eyebrow")}</Eyebrow>
        <h1 className="mt-2 text-[1.5rem] font-semibold leading-tight tracking-[-0.02em] sm:text-[1.75rem]">
          {t("security.title")}
        </h1>
        <p className="mt-1.5 max-w-[64ch] text-sm leading-relaxed text-muted-foreground">
          {verdict}{" "}
          <span className={cn("font-medium", findingCount > 0 ? "text-warning" : "text-pl-pos")}>
            {findingCount > 0
              ? t("security.verdict.findings").replace("{n}", findingCount)
              : t("security.verdict.clean")}
          </span>
        </p>
        <p className="mt-1 max-w-[64ch] text-[0.75rem] leading-relaxed text-muted-foreground/80 [@media(max-height:860px)]:hidden">
          {t("security.footnote")}
        </p>
      </div>
      <div className="flex max-w-full shrink-0 flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onCopy}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[0.8125rem] font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground [@media(pointer:coarse)]:h-11",
            RING,
          )}
        >
          <HugeiconsIcon icon={copied ? CheckmarkCircle02Icon : Copy01Icon} className="size-4" strokeWidth={1.8} />
          {copied ? t("security.copied") : t("security.copy")}
        </button>
        {onAdd && (
          <button
            type="button"
            onClick={onAdd}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground/[0.045] px-3 text-[0.8125rem] font-semibold text-foreground transition-colors hover:bg-foreground/[0.08] [@media(pointer:coarse)]:h-11",
              RING,
            )}
          >
            <HugeiconsIcon icon={UserAdd01Icon} className="size-4" strokeWidth={1.8} />
            {t("security.add.button")}
          </button>
        )}
        <PnlImportButton />
        <ExportButton onExport={onExport} />
      </div>
    </header>
  )
}
