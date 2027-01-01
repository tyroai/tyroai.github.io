import { HugeiconsIcon } from "@hugeicons/react"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { FileBadge } from "@/components/common/FileBadge"
import { fileMeta } from "@/lib/fileMeta"
import { useDrivePreview } from "@/hooks/useDrivePreview"
import { useDriveThumbnail } from "@/hooks/useDriveThumbnail"
import { useLocale } from "@/hooks/useLocale"

export function FilePreviewDialog({ item, onClose }) {
  return (
    <Dialog open={Boolean(item)} onOpenChange={(o) => !o && onClose()}>
      {item && <Body item={item} onClose={onClose} />}
    </Dialog>
  )
}

function Body({ item, onClose }) {
  const { t, locale } = useLocale()
  const preview = useDrivePreview(item.driveId, item.itemId, true)
  const { url: thumb } = useDriveThumbnail(item.driveId, item.itemId, true)
  const meta = fileMeta(item, locale)

  return (
    <DialogContent
      showCloseButton={false}
      data-files-layer=""
      size="full"
      className="flex flex-col gap-0 overflow-hidden p-0 sm:max-h-none sm:pb-0"
    >
      <div className="flex items-center gap-3 border-b border-border/60 px-4 py-3">
        <FileBadge item={{ ...item, kind: "file" }} size="md" />
        <div className="min-w-0 flex-1">
          <DialogTitle className="truncate text-[0.875rem] font-semibold leading-tight">
            {item.name}
          </DialogTitle>
          <DialogDescription className="mt-0.5 truncate text-[0.71875rem] leading-tight">
            {meta || t("files.preview")}
          </DialogDescription>
        </div>
        {item.webUrl && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.open(item.webUrl, "_blank", "noopener,noreferrer")}
            className="hidden h-8 shrink-0 gap-1.5 rounded-lg text-[0.75rem] sm:inline-flex"
          >
            {t("files.openInBrowser")}
            <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-3.5" strokeWidth={2} />
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t("sheet.close")}
          onClick={onClose}
          className="size-8 shrink-0 rounded-lg [&_svg]:!size-4"
        >
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
        </Button>
      </div>

      <div className="min-h-0 flex-1 bg-foreground/[0.04]">
        {preview.status === "loading" && (
          <div className="grid h-full place-items-center">
            <span className="size-7 animate-spin rounded-full border-2 border-foreground/15 border-t-brand" />
          </div>
        )}

        {preview.status === "ready" && (
          <iframe
            title={item.name}
            src={preview.url}
            className="h-full w-full border-0 bg-background"
            allow="fullscreen"
          />
        )}

        {preview.status === "unavailable" && (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-6 py-8 text-center">
            {thumb ? (
              <img
                src={thumb}
                alt=""
                className="max-h-[60%] max-w-full rounded-lg object-contain shadow-lg ring-1 ring-foreground/10"
              />
            ) : (
              <FileBadge item={{ ...item, kind: "file" }} size="lg" />
            )}
            <div>
              <p className="text-[0.8125rem] font-medium text-foreground/80">
                {t("files.previewUnavailable")}
              </p>
              {item.webUrl && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(item.webUrl, "_blank", "noopener,noreferrer")}
                  className="mt-3 h-8 gap-1.5 rounded-lg text-[0.75rem]"
                >
                  {t("files.openInBrowser")}
                  <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-3.5" strokeWidth={2} />
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </DialogContent>
  )
}
