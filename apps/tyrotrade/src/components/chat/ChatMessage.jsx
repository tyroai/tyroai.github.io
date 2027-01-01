import { lazy, memo, Suspense, useMemo, useState } from "react"
import { motion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import ChartColumnIcon from "@hugeicons/core-free-icons/ChartColumnIcon"
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon"
import Share03Icon from "@hugeicons/core-free-icons/Share03Icon"
import FireIcon from "@hugeicons/core-free-icons/FireIcon"
import SnowIcon from "@hugeicons/core-free-icons/SnowIcon"
import ArchiveRestoreIcon from "@hugeicons/core-free-icons/ArchiveRestoreIcon"
import ArrowMoveDownLeftIcon from "@hugeicons/core-free-icons/ArrowMoveDownLeftIcon"
import Download01Icon from "@hugeicons/core-free-icons/Download01Icon"
import File01Icon from "@hugeicons/core-free-icons/File01Icon"
import Refresh01Icon from "@hugeicons/core-free-icons/Refresh01Icon"
import Tick01Icon from "@hugeicons/core-free-icons/Tick01Icon"
import { toast } from "sonner"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import remarkBreaks from "remark-breaks"
import { TeamsGlyph } from "./TeamsGlyph"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog"
import { AgentActivity, AgentActivitySummary } from "@/components/chat/AgentActivity"
import { markdownToPlainText } from "@/lib/plainText"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

const MessageInsights = lazy(() =>
  import("@/components/chat/MessageInsights").then((m) => ({ default: m.MessageInsights })),
)
const AdaptiveCardView = lazy(() =>
  import("./AdaptiveCardView").then((m) => ({ default: m.AdaptiveCardView })),
)
const TeamsShareDialog = lazy(() => import("./TeamsShareDialog"))

function LazyBlock({ className }) {
  return <div className={cn("animate-pulse rounded-2xl bg-muted/40", className)} />
}
import { allChartable } from "@/lib/markdownTable"
import { normalizeBotMarkdown } from "@/lib/markdown"
import { getDateTimeFormat } from "@/lib/intl-cache"
import { useLocale } from "@/hooks/useLocale"
import { useMe } from "@/hooks/useMe"
import { UserAvatar } from "@/components/common/UserAvatar"
import { IconOrLogo } from "@/components/common/IconOrLogo"
import { useConfig } from "@/hooks/useConfig"

const TIME_FORMAT_OPTIONS = { hour: "2-digit", minute: "2-digit" }

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

const MARKDOWN_COMPONENTS = {
  a: (props) => {
    const { node, ...rest } = props
    void node
    return <a {...rest} target="_blank" rel="noopener noreferrer" />
  },
  img: (props) => {
    const { node, ...rest } = props
    void node
    return <BotMarkdownImage {...rest} />
  },
}

function BotMarkdownImage({ src, alt, ...rest }) {
  const [failed, setFailed] = useState(false)
  if (failed || !src) return null
  return (
    <img
      {...rest}
      src={src}
      alt={alt ?? ""}
      onError={() => setFailed(true)}
      className="my-2 max-h-80 max-w-full rounded-lg object-contain"
    />
  )
}

function attachmentImageSrc(att) {
  const type = att?.contentType || ""
  if (!type.startsWith("image/")) return null
  const asSrc = (s) => {
    if (typeof s !== "string" || !s) return null
    return s.startsWith("data:") || /^https?:/i.test(s) ? s : `data:${type};base64,${s}`
  }
  if (att.contentUrl) return asSrc(att.contentUrl)
  const c = att.content
  if (typeof c === "string") return asSrc(c)
  if (c && typeof c === "object") return asSrc(c.url || c.downloadUrl || c.data || c.base64)
  return null
}

function BotImage({ src, name }) {
  return (
    <a href={src} target="_blank" rel="noopener noreferrer" className="block max-w-full">
      <img
        src={src}
        alt={name || ""}
        className="max-h-[70vh] w-auto max-w-full rounded-2xl rounded-tl-md border border-border bg-card object-contain"
      />
    </a>
  )
}

function attachmentDownloadUrl(att) {
  if (att?.contentUrl) return att.contentUrl
  const c = att?.content
  if (c && typeof c === "object") return c.downloadUrl || c.url || null
  return null
}

function FileAttachment({ att }) {
  const { t } = useLocale()
  const url = attachmentDownloadUrl(att)
  if (!url) return null
  const name = att.name || att.content?.name || t("chat.attach.file")
  return (
    <a
      href={url}
      download={name}
      target="_blank"
      rel="noopener noreferrer"
      className="group inline-flex max-w-full items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm transition hover:border-brand-via/50 hover:bg-brand-soft/20"
    >
      <HugeiconsIcon icon={File01Icon} className="size-4 shrink-0 text-brand-deep" strokeWidth={1.6} />
      <span className="max-w-[12.5rem] truncate font-medium" title={name}>
        {name}
      </span>
      <HugeiconsIcon
        icon={Download01Icon}
        className="size-4 shrink-0 text-muted-foreground transition group-hover:text-brand-deep"
        strokeWidth={1.8}
      />
    </a>
  )
}

function formatTime(date, locale) {
  return getDateTimeFormat(locale, TIME_FORMAT_OPTIONS).format(date)
}

const BUBBLE_MAX_WIDTH = "max-w-[88%] sm:max-w-[78%] md:max-w-[65ch]"

const START_KINDS = {
  warm: { icon: FireIcon, tone: "text-amber-600/80 hover:text-amber-600 dark:text-amber-400/80 dark:hover:text-amber-400" },
  resumed: { icon: ArchiveRestoreIcon, tone: "text-muted-foreground/60 hover:text-foreground" },
  cold: { icon: SnowIcon, tone: "text-muted-foreground/50 hover:text-foreground" },
}

function StartBadge({ start }) {
  const { t, locale } = useLocale()
  const [open, setOpen] = useState(false)
  const secs = useMemo(
    () => new Intl.NumberFormat(locale || "tr", { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    [locale],
  )
  const spec = start ? START_KINDS[start.kind] : null
  if (!spec) return null
  const row = (label, ms, unknown) => (
    <span className="flex w-full items-baseline justify-between gap-4">
      <span className="opacity-70">{label}</span>
      {
}
      <span className="tabular-nums">{ms == null ? unknown : `${secs.format(ms / 1000)}s`}</span>
    </span>
  )
  return (
    <TooltipProvider>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={t(`chat.message.start.${start.kind}.label`)}
            className={cn(
              "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition hover:bg-muted",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
              spec.tone,
            )}
          >
            <HugeiconsIcon icon={spec.icon} className="size-3.5" strokeWidth={1.8} />
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={6} className="max-w-[18rem] flex-col items-start gap-1 py-2">
          <span className="font-semibold">{t(`chat.message.start.${start.kind}.title`)}</span>
          <span className="opacity-80">{t(`chat.message.start.${start.kind}.body`)}</span>
          {
}
          {start.kind !== "resumed" && (
            <span className="mt-1 flex w-full flex-col gap-0.5">
              {row(t("chat.message.start.handshake"), start.handshakeMs, "—")}
              {start.kind === "warm" &&
                row(t("chat.message.start.turn"), start.warmTurnMs, t("chat.message.start.turnUnknown"))}
            </span>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

function CopyButton({ content }) {
  const { t } = useLocale()
  const [copied, setCopied] = useState(false)
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(content ?? "")
      setCopied(true)
      toast.success(t("chat.message.copied"))
      setTimeout(() => setCopied(false), 1600)
    } catch {
      toast.error(t("chat.message.copyFailed"))
    }
  }
  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={t("chat.message.copy")}
      title={t("chat.message.copy")}
      className={cn(
        "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground/60",
        "transition hover:bg-muted hover:text-foreground",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
      )}
    >
      <HugeiconsIcon
        icon={copied ? Tick01Icon : Copy01Icon}
        className={cn("size-3.5", copied && "text-brand-via")}
        strokeWidth={1.8}
      />
    </button>
  )
}

const SHARE_URL_MAX = 3000

function WhatsAppGlyph({ className }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" className={className}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  )
}

function TeamsButton({ content }) {
  const { t } = useLocale()
  const [open, setOpen] = useState(false)
  const text = useMemo(() => markdownToPlainText(content), [content])
  if (!text) return null

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("chat.message.teams")}
        title={t("chat.message.teams")}
        className={cn(
          "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground/60",
          "transition hover:bg-muted hover:text-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
        )}
      >
        {
}
        <TeamsGlyph className="size-4" />
      </button>
      {open && (
        <Suspense fallback={null}>
          <TeamsShareDialog text={text} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </Dialog>
  )
}

function WhatsAppButton({ content }) {
  const { t } = useLocale()
  const text = useMemo(() => markdownToPlainText(content), [content])
  if (!text) return null

  async function handleWhatsApp() {
    if (text.length <= SHARE_URL_MAX) {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener")
      return
    }
    if (navigator.share) {
      try {
        await navigator.share({ text })
      } catch (err) {
        if (err?.name !== "AbortError") toast.error(t("chat.message.shareFailed"))
      }
      return
    }
    navigator.clipboard
      ?.writeText(text)
      .then(() => toast.success(t("chat.message.whatsapp.copied")))
      .catch(() => toast.error(t("chat.message.copyFailed")))
    window.open("https://wa.me/", "_blank", "noopener")
  }

  return (
    <button
      type="button"
      onClick={handleWhatsApp}
      aria-label={t("chat.message.whatsapp")}
      title={t("chat.message.whatsapp")}
      className={cn(
        "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground/60",
        "transition hover:bg-muted hover:text-foreground",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
      )}
    >
      <WhatsAppGlyph className="size-3.5" />
    </button>
  )
}

function ShareButton({ content }) {
  const { t } = useLocale()
  const text = useMemo(() => markdownToPlainText(content), [content])
  if (!text) return null

  async function handleShare() {
    try {
      if (navigator.share) {
        await navigator.share({ text })
        return
      }
      const short = text.length > SHARE_URL_MAX ? `${text.slice(0, SHARE_URL_MAX)}…` : text
      window.open(`https://wa.me/?text=${encodeURIComponent(short)}`, "_blank", "noopener")
    } catch (err) {
      if (err?.name === "AbortError") return
      toast.error(t("chat.message.shareFailed"))
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-label={t("chat.message.share")}
      title={t("chat.message.share")}
      className={cn(
        "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground/60",
        "transition hover:bg-muted hover:text-foreground",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
      )}
    >
      <HugeiconsIcon icon={Share03Icon} className="size-3.5" strokeWidth={1.8} />
    </button>
  )
}

function RetryButton({ message, onRetry }) {
  const { t } = useLocale()
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("chat.message.retry")}
        title={t("chat.message.retry")}
        className={cn(
          "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground/60",
          "transition hover:bg-muted hover:text-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
        )}
      >
        <HugeiconsIcon icon={Refresh01Icon} className="size-3.5" strokeWidth={1.8} />
      </button>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{t("chat.retry.title")}</DialogTitle>
          <DialogDescription>{t("chat.retry.desc")}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" size="sm">
              {t("chat.retry.cancel")}
            </Button>
          </DialogClose>
          <Button
            size="sm"
            onClick={() => {
              setOpen(false)
              onRetry?.(message)
            }}
          >
            {t("chat.retry.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ChatMessageInner({ message, onCardAction, onSuggestedAction, onRetry }) {
  const { t, locale } = useLocale()
  const { getAgent } = useConfig()
  const me = useMe()
  const isUser = message.role === "user"
  const time = message.time instanceof Date ? message.time : new Date(message.time)
  const [showChart, setShowChart] = useState(false)
  const charts = useMemo(
    () => (isUser ? [] : allChartable(message.content)),
    [isUser, message.content],
  )
  const chart = charts.length > 0

  if (isUser) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="flex items-start justify-end gap-2"
      >
        {
}
        <div className={cn("flex min-w-0 flex-col items-end gap-1.5", BUBBLE_MAX_WIDTH)}>
          {
}
          {message.content && (
            <div className="rounded-2xl rounded-tr-md border border-brand-via/30 bg-brand-soft/40 px-4 py-2.5 text-sm leading-relaxed text-foreground [overflow-wrap:anywhere] @max-3xl/chat:px-3 @max-3xl/chat:py-2 @max-3xl/chat:text-[0.8125rem]">
              {message.content}
            </div>
          )}
          {message.attachments?.length > 0 && (
            <div className="flex flex-wrap justify-end gap-1.5">
              {message.attachments.map((att, i) => (
                <div
                  key={i}
                  className="inline-flex max-w-full items-center gap-2 rounded-lg border border-brand-via/30 bg-card px-2 py-1 text-xs"
                >
                  <HugeiconsIcon icon={File01Icon} className="size-3.5 shrink-0 text-brand-deep" strokeWidth={1.6} />
                  <span className="max-w-[10rem] truncate font-medium" title={att.name}>
                    {att.name}
                  </span>
                  {att.size != null && (
                    <span className="tabular-nums text-muted-foreground">{formatFileSize(att.size)}</span>
                  )}
                </div>
              ))}
            </div>
          )}
          <span className="text-[0.625rem] tabular-nums text-muted-foreground/70">
            {formatTime(time, locale)}
          </span>
        </div>
        {
}
        <UserAvatar photoUrl={me.photoUrl} label={me.fullName} className="size-7 shrink-0" />
      </motion.div>
    )
  }

  const agent = getAgent(message.agent)
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="flex items-start gap-2"
    >
      <div className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-brand-from via-brand-via to-brand-to text-white">
        <IconOrLogo iconName={agent?.iconName} logo={agent?.logo} className="size-3.5" />
      </div>
      <div className={cn("flex min-w-0 flex-col items-start", BUBBLE_MAX_WIDTH)}>
        <div className="mb-1 flex items-center gap-1.5">
          <span className="text-[0.6875rem] font-semibold text-foreground/80">{agent?.name}</span>
        </div>
        {
}
        <div className="flex w-full min-w-0 flex-col gap-2">
          {message.content && <AgentActivitySummary steps={message.activity?.steps} />}
          {message.content && (
            <div
              className={cn(
                "rounded-2xl rounded-tl-md border border-border bg-card px-4 py-2.5",
                "text-sm leading-relaxed text-foreground @max-3xl/chat:text-[0.8125rem]",
                "prose prose-sm max-w-none dark:prose-invert",
                "prose-p:my-1 prose-headings:my-2 prose-ul:my-1 prose-ol:my-1 prose-li:my-0",
                "prose-headings:font-semibold prose-headings:leading-snug",
                "prose-h1:text-[1rem] prose-h2:text-[0.9375rem] prose-h3:text-[0.875rem] prose-h4:text-[0.8125rem]",
                "prose-strong:font-semibold prose-code:rounded prose-code:bg-muted prose-code:px-1 prose-code:py-0.5",
                "prose-hr:my-3 prose-blockquote:my-2",
                "prose-a:text-brand-via prose-a:no-underline hover:prose-a:underline",
                "prose-p:[overflow-wrap:anywhere] prose-li:[overflow-wrap:anywhere] prose-a:[overflow-wrap:anywhere]",
                "prose-table:my-2 prose-table:block prose-table:w-full prose-table:overflow-x-auto",
                "prose-th:border prose-th:border-border prose-th:bg-muted/60 prose-th:px-2 prose-th:py-1 prose-th:text-left prose-th:font-semibold",
                "prose-td:border prose-td:border-border prose-td:px-2 prose-td:py-1 prose-td:align-top",
              )}
            >
              {
}
              <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkBreaks]}
                components={MARKDOWN_COMPONENTS}
              >
                {normalizeBotMarkdown(message.content)}
              </ReactMarkdown>
            </div>
          )}
          {chart && showChart && (
            <Suspense fallback={<LazyBlock className="h-56 w-full" />}>
              <MessageInsights analyses={charts} />
            </Suspense>
          )}
          {message.attachments?.map((att, i) =>
            att.contentType === "application/vnd.microsoft.card.adaptive" ? (
              <div key={i} className="rounded-2xl rounded-tl-md border border-border bg-card px-4 py-3">
                <Suspense fallback={<LazyBlock className="h-20 w-full" />}>
                  <AdaptiveCardView card={att.content} onAction={onCardAction} />
                </Suspense>
              </div>
            ) : attachmentImageSrc(att) ? (
              <BotImage key={i} src={attachmentImageSrc(att)} name={att.name} />
            ) : attachmentDownloadUrl(att) ? (
              <FileAttachment key={i} att={att} />
            ) : null,
          )}
          {!message.content && !message.attachments?.length && !message.suggestedActions?.length && !message.incomplete && (
            <div className="rounded-2xl rounded-tl-md border border-border bg-card px-4 py-2.5">
              <AgentActivity activity={message.activity} />
            </div>
          )}
          {
}
          {message.suggestedActions?.length > 0 && (
            <div className="mt-0.5 flex w-full min-w-0 flex-col">
              <p className="px-1.5 pb-0.5 text-[0.71875rem] font-medium text-muted-foreground">
                {t("chat.message.suggestions")}
              </p>
              {message.suggestedActions.map((action, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onSuggestedAction?.(action)}
                  className={cn(
                    "agent-row -mx-1.5 flex items-start gap-2 rounded-lg border-b border-border/60",
                    "px-1.5 py-2 text-left text-[0.78125rem] text-foreground transition",
                    "last:border-b-0 hover:bg-accent/50",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                  )}
                  style={{ animationDelay: `${Math.min(i, 5) * 90}ms` }}
                >
                  <HugeiconsIcon
                    icon={ArrowMoveDownLeftIcon}
                    className="mt-[0.1875rem] size-3 shrink-0 text-muted-foreground/70"
                    strokeWidth={2}
                  />
                  <span className="min-w-0 flex-1">{action.title || action.value}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        {
}
        <div className="mt-0.5 flex items-center gap-1 text-muted-foreground/70">
          <span className="text-[0.625rem] tabular-nums">{formatTime(time, locale)}</span>
          {message.incomplete && (
            <span className="inline-flex items-center gap-1 text-[0.625rem] font-medium text-amber-600 dark:text-amber-400">
              <HugeiconsIcon icon={Alert02Icon} className="size-3" strokeWidth={1.8} />
              {t("chat.message.incomplete")}
            </span>
          )}
          <StartBadge start={message.start} />
          <CopyButton content={message.content} />
          <ShareButton content={message.content} />
          <TeamsButton content={message.content} />
          <WhatsAppButton content={message.content} />
          {
}
          {chart && (
            <button
              type="button"
              onClick={() => setShowChart((v) => !v)}
              aria-pressed={showChart}
              title={t(showChart ? "chat.chart.hide" : "chat.chart.show")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.625rem] font-medium transition",
                showChart
                  ? "bg-brand-soft/60 text-brand"
                  : "text-muted-foreground/70 hover:bg-accent/60 hover:text-foreground",
              )}
            >
              <HugeiconsIcon icon={ChartColumnIcon} className="size-3" strokeWidth={2} />
              {t(showChart ? "chat.chart.hide" : "chat.chart.show")}
              { }
              {!showChart && charts.length > 1 && (
                <span className="ml-1 tabular-nums text-muted-foreground/60">· {charts.length}</span>
              )}
            </button>
          )}
          {message.incomplete && message.retry && <RetryButton message={message} onRetry={onRetry} />}
        </div>
      </div>
    </motion.div>
  )
}

export const ChatMessage = memo(ChatMessageInner, (prev, next) =>
  prev.message === next.message &&
  prev.onCardAction === next.onCardAction &&
  prev.onSuggestedAction === next.onSuggestedAction &&
  prev.onRetry === next.onRetry,
)
