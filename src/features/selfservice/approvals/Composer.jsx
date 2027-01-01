import { useId, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Loading03Icon from "@hugeicons/core-free-icons/Loading03Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { BottomSheet } from "@/components/common/BottomSheet"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { countText } from "../kinds"
import { DelegatePicker } from "../request/delegate/DelegatePicker"
import { OriginatorFace } from "./ApprovalRow"
import { ACTION_ICON } from "./kindLook"
import { needsComment } from "@/lib/approvals/model"
import { docLine } from "./lib/approvalText"

/** Kimin, neyin üstünde işlem yapıldığı: tek talepte yüz + ad + belge, çokta sayı ve adlar. */
function Targets({ targets }) {
  const { t, locale } = useLocale()
  if (targets.length === 1) {
    const item = targets[0]
    return (
      <div className="ap-compose-target">
        <OriginatorFace item={item} photo={null} className="size-9" />
        <span className="min-w-0">
          <span className="block truncate text-[0.875rem] font-semibold">
            {item.originator.name}
          </span>
          <span className="block truncate text-[0.75rem] text-muted-foreground">
            {docLine(item, t, locale)}
          </span>
        </span>
      </div>
    )
  }
  const names = [...new Set(targets.map((i) => i.originator.name))]
  return (
    <div className="ap-compose-target">
      <span className="min-w-0">
        <span className="block text-[0.875rem] font-semibold">
          {countText(t, locale, "approvals.compose.count", targets.length)}
        </span>
        <span className="line-clamp-2 text-[0.75rem] text-muted-foreground">
          {names.slice(0, 4).join(", ")}
          {names.length > 4 && ` +${names.length - 4}`}
        </span>
      </span>
    </div>
  )
}

function Body({ draft, comment, setComment, person, setPerson, tried, inputRef, onSubmit }) {
  const { t } = useLocale()
  const id = useId()
  const { action } = draft
  const required = needsComment(action)
  const missing = tried && required && !comment.trim()
  return (
    <div className="ap-compose">
      <Targets targets={draft.targets} />
      {action === "Recall" && (
        <p className="text-[0.75rem] text-muted-foreground">{t("approvals.compose.recallNote")}</p>
      )}
      {action === "Delegate" && (
        <DelegatePicker
          id={`${id}-to`}
          value={person}
          onChange={setPerson}
          state={tried && !person ? "error" : null}
        />
      )}
      <label className="ap-compose-field" htmlFor={`${id}-c`}>
        <span className="flex items-baseline justify-between gap-2 text-[0.75rem]">
          <span className="font-medium text-foreground/80">{t("approvals.compose.comment")}</span>
          <span className={cn(missing ? "text-danger-ink" : "text-muted-foreground")}>
            {t(required ? "approvals.compose.required" : "approvals.compose.optional")}
          </span>
        </span>
        <textarea
          id={`${id}-c`}
          ref={inputRef}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault()
              onSubmit()
            }
          }}
          rows={3}
          maxLength={1000}
          aria-invalid={missing || undefined}
          placeholder={t(`approvals.compose.placeholder.${required ? "why" : "note"}`)}
          enterKeyHint="send"
          className="ap-comment"
        />
      </label>
    </div>
  )
}

/**
 * Karar kartı — işlemden önce son bakış: kime ne yapılıyor, yorum (reddetme ve değişiklik
 * istemede zorunlu: talep sahibi gerekçeyi görür), yönlendirmede kişi. Masaüstünde ortada küçük
 * pencere, telefonda alttan çekmece. Ctrl/⌘+Enter gönderir; onayda düğme odakta (Enter yeter).
 */
export function Composer({ draft, busy = false, onCancel, onSubmit }) {
  // Kapanırken son taslak çizilmeye devam eder (kapanış hareketi oynasın).
  const [kept, setKept] = useState(draft)
  if (draft && draft !== kept) setKept(draft)
  const shown = draft ?? kept
  if (!shown) return null
  // Her yeni taslak yeni kart: yorum ve kişi sıfırdan başlar.
  return (
    <Card
      key={shown.key}
      draft={shown}
      open={Boolean(draft)}
      busy={busy}
      onCancel={onCancel}
      onSubmit={onSubmit}
    />
  )
}

function Card({ draft, open, busy, onCancel, onSubmit }) {
  const { t } = useLocale()
  const mobile = useIsMobile()
  const [comment, setComment] = useState("")
  const [person, setPerson] = useState(null)
  const [tried, setTried] = useState(false)
  const inputRef = useRef(null)
  const confirmRef = useRef(null)
  const { action, targets } = draft
  const many = targets.length > 1
  const submit = () => {
    if (busy) return
    setTried(true)
    if (needsComment(action) && !comment.trim()) return inputRef.current?.focus()
    if (action === "Delegate" && !person) return
    onSubmit({ comment, target: person })
  }
  const title = t(`approvals.compose.title.${action}`)
  const label = t(`approvals.action.${action}`)
  const confirm = busy
    ? t(`approvals.doing.${action}`)
    : many
      ? t("approvals.compose.confirmMany", { action: label, n: targets.length })
      : label
  const body = (
    <Body
      draft={draft}
      comment={comment}
      setComment={setComment}
      person={person}
      setPerson={setPerson}
      tried={tried}
      inputRef={inputRef}
      onSubmit={submit}
    />
  )
  const buttons = (
    <>
      <ActionButton tone="soft" size="page" onClick={onCancel} disabled={busy}>
        {t("approvals.compose.cancel")}
      </ActionButton>
      <ActionButton
        ref={confirmRef}
        tone="prominent"
        size="page"
        onClick={submit}
        disabled={busy}
        aria-busy={busy || undefined}
        data-action={action}
        className="ap-confirm"
      >
        <HugeiconsIcon
          icon={busy ? Loading03Icon : ACTION_ICON[action]}
          aria-hidden="true"
          strokeWidth={2.2}
          className={busy ? "ap-spin" : undefined}
        />
        {confirm}
      </ActionButton>
    </>
  )
  // İlk odak: yorumu zorunlu olan işlemde yazı alanı, onayda gönder düğmesi.
  const autoFocus = (e) => {
    e.preventDefault()
    const el = needsComment(action) || action === "Delegate" ? inputRef.current : confirmRef.current
    el?.focus()
  }
  if (mobile)
    return (
      <BottomSheet
        open={open}
        onOpenChange={(o) => !o && onCancel()}
        title={title}
        onOpenAutoFocus={autoFocus}
        footer={<div className="ap-compose-foot">{buttons}</div>}
      >
        {body}
      </BottomSheet>
    )
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent
        showCloseButton={false}
        onOpenAutoFocus={autoFocus}
        className="w-[calc(100vw-2rem)] max-w-[28rem] gap-0 p-0"
      >
        <div className="ap-compose-head" data-action={action}>
          <span className="ap-compose-icon" aria-hidden="true">
            <HugeiconsIcon icon={ACTION_ICON[action]} strokeWidth={2} />
          </span>
          <DialogTitle className="text-[1.0625rem] font-semibold tracking-[-0.01em]">
            {title}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t("approvals.compose.description")}
          </DialogDescription>
        </div>
        {/* min-w-0: pencere ızgara; uzun (kesilen) belge satırı sütunu genişletip içeriği taşırmasın. */}
        <div className="min-w-0 px-5">{body}</div>
        <div className="ap-compose-foot px-5 pb-5">{buttons}</div>
      </DialogContent>
    </Dialog>
  )
}
