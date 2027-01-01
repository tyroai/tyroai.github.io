import { useState } from "react"
import { useMsal } from "@azure/msal-react"
import { HugeiconsIcon } from "@hugeicons/react"
import JusticeScale01Icon from "@hugeicons/core-free-icons/JusticeScale01Icon"
import SentIcon from "@hugeicons/core-free-icons/SentIcon"
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ErrorCause } from "@/components/common/ErrorCause"
import { Textarea } from "@/components/ui/textarea"
import { useLocale } from "@/hooks/useLocale"
import { useMe } from "@/hooks/useMe"
import { requestGraphScopes } from "@/lib/graph"
import { ETHICS_LINE, ETHICS_MAIL_SCOPES, sendEthicsReport } from "@/features/feed/lib/ethicsLine"
import { showResultToast } from "@/lib/refreshToast"
import { cn } from "@/lib/utils"
import "@/components/common/fab.css"
import "./mobile/feedMobile.css"

export function EthicsHotline() {
  const { t, locale } = useLocale()
  const { instance, accounts } = useMsal()
  const me = useMe()
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const [cause, setCause] = useState(null)

  const text = message.trim()
  const canSend = text.length > 0 && !sending
  const remaining = ETHICS_LINE.maxChars - message.length

  async function send() {
    if (!canSend) return
    setError(null)
    setSending(true)
    const payload = { reporter: me.fullName, message: text }
    let res = await sendEthicsReport(instance, accounts[0], payload)
    if (!res.ok && res.reason === "denied") {
      const granted = await requestGraphScopes(instance, accounts[0], ETHICS_MAIL_SCOPES)
      if (granted) res = await sendEthicsReport(instance, accounts[0], payload)
    }
    setSending(false)
    setCause(res.cause ?? null)
    if (res.ok) {
      showResultToast({ title: t("ethics.sentTitle"), detail: t("ethics.sentDetail") })
      setMessage("")
      setOpen(false)
      return
    }
    setError(
      res.reason === "denied"
        ? t("ethics.denied")
        : res.reason === "unauthenticated"
          ? t("ethics.signedOut")
          : t("ethics.failed", { detail: res.detail || "" }),
    )
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setError(null)
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className="fab feed-fab group/eth"
        >
          <HugeiconsIcon
            icon={JusticeScale01Icon}
            className="fab-icon shrink-0"
            strokeWidth={2.2}
          />
          <span
            className={cn(
              "max-w-0 overflow-hidden transition-[max-width] duration-200 ease-out motion-reduce:transition-none",
              "group-hover/eth:max-w-44 group-focus-visible/eth:max-w-44",
              "group-data-[state=open]/eth:max-w-44",
            )}
          >
            <span
              lang={locale}
              className="block whitespace-nowrap pl-2 pr-0.5 text-[0.8125rem] font-semibold"
            >
              {t("ethics.fab")}
            </span>
          </span>
        </button>
      </PopoverTrigger>

      <PopoverContent
        side="top"
        align="end"
        aria-label={t("ethics.title")}
        sideOffset={12}
        collisionPadding={16}
        className="w-[min(21rem,calc(100vw-2rem))] gap-3 p-3"
      >
        <div className="flex items-start gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand-on-soft">
            <HugeiconsIcon icon={JusticeScale01Icon} className="size-4" strokeWidth={1.9} />
          </span>
          <div className="min-w-0">
            <PopoverTitle className="text-[0.8125rem] font-semibold leading-tight">
              {t("ethics.title")}
            </PopoverTitle>
            <PopoverDescription className="mt-1 text-[0.75rem] leading-snug">
              {t("ethics.subtitle")}
            </PopoverDescription>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="ethics-message" className="sr-only">
            {t("ethics.label")}
          </label>
          <Textarea
            id="ethics-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={ETHICS_LINE.maxChars}
            rows={4}
            placeholder={t("ethics.placeholder")}
            className="max-h-44 min-h-22 text-[0.8125rem] leading-relaxed"
          />
          {
}
          {remaining <= 200 && (
            <p className="text-right text-[0.6875rem] text-muted-foreground">
              {t("ethics.remaining", { count: remaining })}
            </p>
          )}
        </div>

        {error && (
          <>
            <p className="rounded-lg bg-destructive/10 px-2.5 py-2 text-[0.75rem] leading-snug text-destructive">
              {error}
            </p>
            <ErrorCause detail={cause} className="mt-0" />
          </>
        )}

        {
}
        <p className="text-[0.6875rem] leading-snug text-muted-foreground">{t("ethics.note")}</p>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="h-9 rounded-lg border border-border bg-background px-3 text-[0.8125rem] font-medium text-foreground/85 transition hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 [@media(pointer:coarse)]:min-h-11"
          >
            {t("ethics.cancel")}
          </button>
          {
}
          <button
            type="button"
            onClick={send}
            aria-disabled={!canSend}
            className={cn(
              "flex h-9 items-center gap-1.5 rounded-lg px-3 text-[0.8125rem] font-semibold [@media(pointer:coarse)]:min-h-11",
              "bg-brand-fill-deep text-brand-on-brand ring-1 ring-foreground/15",
              "shadow-sm transition hover:brightness-110",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              !canSend && "cursor-not-allowed opacity-60 hover:brightness-100",
            )}
          >
            <HugeiconsIcon icon={SentIcon} className="size-4" strokeWidth={1.9} />
            {sending ? t("ethics.sending") : t("ethics.send")}
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
