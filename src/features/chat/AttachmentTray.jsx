import { motion, AnimatePresence } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import File01Icon from "@hugeicons/core-free-icons/File01Icon"
import Maximize01Icon from "@hugeicons/core-free-icons/Maximize01Icon"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { useLocale } from "@/hooks/useLocale"
import { formatFileSize } from "./composerFiles"

function AttachmentChip({ att, onPreview, onRemove, onPreviewBroken }) {
  const { t } = useLocale()
  const label = (
    <>
      {
}
      {att.previewUrl ? (
        <img
          src={att.previewUrl}
          alt=""
          onError={onPreviewBroken}
          className="size-6 shrink-0 rounded-md border border-border/60 object-cover"
        />
      ) : (
        <HugeiconsIcon
          icon={File01Icon}
          className="size-3.5 shrink-0 text-brand-deep"
          strokeWidth={1.6}
        />
      )}
      <span className="max-w-[10rem] truncate font-medium" title={att.name}>
        {att.name}
      </span>
      <span className="tabular-nums text-muted-foreground">{formatFileSize(att.size)}</span>
    </>
  )

  return (
    <div className="group inline-flex max-w-full items-center rounded-lg border border-border bg-card pr-1 text-xs">
      {onPreview ? (
        <HoverCard openDelay={280} closeDelay={60}>
          <HoverCardTrigger asChild>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.focus()
                onPreview()
              }}
              aria-haspopup="dialog"
              aria-label={`${t("chat.attach.preview")} — ${att.name}`}
              className="flex min-w-0 items-center gap-2 rounded-l-lg py-1 pl-2 pr-1.5 transition hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand"
            >
              {label}
            </button>
          </HoverCardTrigger>
          {
}
          <HoverCardContent
            side="top"
            align="start"
            sideOffset={10}
            className="w-auto max-w-[20rem] p-2"
          >
            <img
              src={att.previewUrl}
              alt=""
              className="max-h-[13.75rem] max-w-[18.75rem] rounded-lg object-contain"
            />
            <p className="mt-1.5 flex items-center gap-1.5 px-0.5 text-[0.6875rem] text-muted-foreground">
              <HugeiconsIcon icon={Maximize01Icon} className="size-3 shrink-0" strokeWidth={2} />
              {t("chat.attach.enlarge")}
            </p>
          </HoverCardContent>
        </HoverCard>
      ) : (
        <div className="flex min-w-0 items-center gap-2 py-1 pl-2 pr-1.5">{label}</div>
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label={t("chat.attach.remove")}
        className="grid size-5 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
      >
        <HugeiconsIcon icon={Cancel01Icon} className="size-3" strokeWidth={2} />
      </button>
    </div>
  )
}

export function AttachmentTray({
  attachments,
  brokenPreviews,
  onPreview,
  onPreviewBroken,
  onRemove,
}) {
  return (
    <AnimatePresence initial={false}>
      {attachments.length > 0 && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden border-b border-border/60 bg-muted/20"
        >
          <div className="flex flex-wrap gap-2 px-4 py-2.5 sm:px-6">
            {attachments.map((att) => {
              const broken = brokenPreviews.has(att.id)
              return (
                <AttachmentChip
                  key={att.id}
                  att={broken ? { ...att, previewUrl: null } : att}
                  onPreview={att.previewUrl && !broken ? () => onPreview(att.id) : undefined}
                  onPreviewBroken={() => onPreviewBroken(att.id)}
                  onRemove={() => onRemove(att.id)}
                />
              )
            })}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
