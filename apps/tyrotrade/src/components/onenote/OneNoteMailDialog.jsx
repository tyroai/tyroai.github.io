import { useMemo, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import SentIcon from "@hugeicons/core-free-icons/SentIcon"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { RecipientField } from "@/components/common/RecipientField"
import { useLocale } from "@/hooks/useLocale"
import { useRecentPeople } from "@/hooks/useRecentPeople"
import { requestGraphScopes } from "@/lib/graph"
import { noteMail } from "@/lib/onenote/onenoteMail"
import { sendNoteMail } from "@/lib/onenote/sendNoteMail"
import { showResultToast } from "@/lib/refreshToast"
import { MAIL_SEND_SCOPES, unresolvedRecipients } from "@/lib/sendFileMail"

/**
 * Notu e-posta olarak gönderme kutusu (Paylaş › E-postayla gönder). Bağlantı değil NOTUN KENDİSİ
 * biçimiyle postanın gövdesine girer: alıcının deftere erişimi olmak zorunda değil. Alıcılar
 * `RecipientField` (son yazışılanlar önerilir); konu sayfa adı, kişi isterse üste kısa mesaj
 * yazar. Posta kişinin kendi kutusundan gider (`Mail.Send`; `lib/onenote/sendNoteMail`).
 */
export function OneNoteMailDialog({ open, onClose, title, crumb, html }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      {open && <Body onClose={onClose} title={title} crumb={crumb} html={html} />}
    </Dialog>
  )
}

function Body({ onClose, title, crumb, html }) {
  const { t } = useLocale()
  const { instance, accounts } = useMsal()
  const suggestions = useRecentPeople(true)
  const [to, setTo] = useState([])
  const [cc, setCc] = useState([])
  const [subject, setSubject] = useState(title)
  const [message, setMessage] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const canSend = to.length > 0 && subject.trim().length > 0 && !sending && Boolean(html)
  // Önizleme sayısı için (gönderimde yeniden kurulur: mesaj o an yazılan).
  const dropped = useMemo(() => noteMail({ title, crumb, html, t }).droppedImages, [title, crumb, html, t])

  async function send() {
    const missing = unresolvedRecipients([...to, ...cc])
    if (missing.length) {
      setError(t("files.mailNeedsAddress", { names: missing.join(", ") }))
      return
    }
    setError(null)
    setSending(true)
    const mail = noteMail({ title, crumb, html, message, t })
    const args = { to, cc, subject: subject.trim(), mail }
    let res = await sendNoteMail(instance, accounts[0], args)
    // Kapsam girişte ama ondan ÖNCE açılmış oturum taşımıyor olabilir: tıklamayla açılan onay.
    if (!res.ok && res.reason === "denied" && (await requestGraphScopes(instance, accounts[0], MAIL_SEND_SCOPES))) {
      res = await sendNoteMail(instance, accounts[0], args)
    }
    setSending(false)
    if (res.ok) {
      showResultToast({ title: t("files.mailSentTitle"), detail: t("onenote.mail.sentDetail", { name: title }) })
      onClose()
      return
    }
    setError(
      res.reason === "too-large"
        ? t("onenote.mail.tooLarge")
        : res.reason === "denied"
          ? t("files.mailDenied")
          : res.reason === "no-recipient"
            ? t("files.mailNeedsAddress", { names: "" })
            : t("files.mailFailed", { detail: res.detail || "" }),
    )
  }

  return (
    <DialogContent
      showCloseButton={false}
      size="md"
      className="gap-0"
    >
      <div className="flex items-start gap-3 border-b border-border/60 pb-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
          <HugeiconsIcon icon={Mail01Icon} className="size-4.5" strokeWidth={1.8} />
        </span>
        <div className="min-w-0 flex-1">
          <DialogTitle className="truncate text-[0.875rem] font-semibold leading-tight">
            {t("onenote.mail.title")}
          </DialogTitle>
          <DialogDescription dir="auto" className="mt-0.5 truncate text-[0.71875rem] leading-tight">
            {[title, crumb].filter(Boolean).join(" · ")}
          </DialogDescription>
        </div>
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

      <div className="space-y-3 py-3">
        <RecipientField
          id="note-mail-to"
          label={t("files.mailTo")}
          value={to}
          onChange={setTo}
          suggestions={suggestions}
          placeholder={t("files.mailToPlaceholder")}
        />
        <RecipientField
          id="note-mail-cc"
          label={t("files.mailCc")}
          value={cc}
          onChange={setCc}
          suggestions={suggestions}
          placeholder={t("files.mailCcPlaceholder")}
        />
        <div className="space-y-1.5">
          <Label htmlFor="note-mail-subject" className="text-[0.71875rem] text-muted-foreground">
            {t("files.mailSubject")}
          </Label>
          <Input
            id="note-mail-subject"
            dir="auto"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="h-9 text-[0.78125rem]"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="note-mail-message" className="text-[0.71875rem] text-muted-foreground">
            {t("onenote.mail.message")}
          </Label>
          <Textarea
            id="note-mail-message"
            dir="auto"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t("onenote.mail.messagePlaceholder")}
            rows={3}
            className="resize-none text-[0.78125rem]"
          />
        </div>
        <p className="text-[0.6875rem] leading-snug text-muted-foreground">
          {t("onenote.mail.note")}
          {dropped > 0 && ` ${t("onenote.mail.dropped", { n: dropped })}`}
        </p>
      </div>

      {error && (
        <p className="mb-3 rounded-lg bg-destructive/10 px-2.5 py-2 text-[0.71875rem] leading-snug text-destructive">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-2 border-t border-border/60 pt-3">
        <Button
          type="button"
          disabled={!canSend}
          onClick={send}
          className="h-9 shrink-0 gap-1.5 rounded-lg text-[0.78125rem]"
        >
          <HugeiconsIcon icon={SentIcon} className="size-4" strokeWidth={1.9} />
          {sending ? t("files.mailSending") : t("files.mailSend")}
        </Button>
      </div>
    </DialogContent>
  )
}
