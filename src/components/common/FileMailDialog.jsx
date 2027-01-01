import { useState } from "react"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import { useMsal } from "@azure/msal-react"
import { Dialog } from "@/components/ui/dialog"
import { MailCompose } from "@/components/common/MailCompose"
import { fileMeta } from "@/lib/fileMeta"
import { useRecentPeople } from "@/hooks/useRecentPeople"
import { sendWithConsent, unresolvedRecipients } from "@/lib/mailSend"
import { MAX_ATTACHMENT_BYTES, sendFileMail } from "@/lib/sendFileMail"
import { showResultToast } from "@/lib/refreshToast"
import { useLocale } from "@/hooks/useLocale"


export function FileMailDialog({ item, onClose }) {
  return (
    <Dialog open={Boolean(item)} onOpenChange={(o) => !o && onClose()}>
      {item && <Body item={item} onClose={onClose} />}
    </Dialog>
  )
}

function Body({ item, onClose }) {
  const { t, locale } = useLocale()
  const { instance, accounts } = useMsal()
  const suggestions = useRecentPeople(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const [to, setTo] = useState([])
  const [cc, setCc] = useState([])

  const [subject, setSubject] = useState(() => item.name.replace(/\.[^.]+$/, ""))
  const [body, setBody] = useState(() => t("files.mailBodyDefault"))

  const canSend = to.length > 0 && subject.trim().length > 0 && !sending
  const tooLarge = item.size != null && item.size > MAX_ATTACHMENT_BYTES

  async function sendDirect() {
    const missing = unresolvedRecipients([...to, ...cc])
    if (missing.length) {
      setError(t("files.mailNeedsAddress", { names: missing.join(", ") }))
      return
    }
    setError(null)
    setSending(true)
    const res = await sendWithConsent(instance, accounts[0], () =>
      sendFileMail(instance, accounts[0], { item, to, cc, subject: subject.trim(), body }),
    )
    setSending(false)
    if (res.ok) {
      showResultToast({
        title: t("files.mailSentTitle"),
        detail: t("files.mailSentDetail", { name: item.name }),
      })
      onClose()
      return
    }
    setError(
      res.reason === "too-large"
        ? t("files.mailTooLarge")
        : res.reason === "denied"
          ? t("files.mailDenied")
          : res.reason === "no-recipient"
            ? t("files.mailNeedsAddress", { names: to.map((p) => p.name).join(", ") })
            : res.reason === "no-file"
              ? t("files.mailNoFile")
              :
                t("files.mailFailed", { detail: res.detail || "" }),
    )
  }

  const ext = item.name.match(/\.([a-z0-9]{1,5})$/i)?.[1] ?? "file"

  return (
    <MailCompose
      icon={Mail01Icon}
      title={t("files.mailTitle")}
      subtitle={item.name}
      onClose={onClose}
      layerProps={{ "data-files-layer": "" }}
      to={to}
      onTo={setTo}
      cc={cc}
      onCc={setCc}
      suggestions={suggestions}
      subject={subject}
      onSubject={setSubject}
      body={body}
      onBody={setBody}
      attachment={{ badge: ext, name: item.name, meta: fileMeta(item, locale) }}
      error={error ?? (tooLarge ? t("files.mailTooLarge") : null)}
      note={t("files.mailHandoffNote")}
      send={{
        label: sending ? t("files.mailSending") : t("files.mailSend"),
        onClick: sendDirect,
        disabled: !canSend || tooLarge,
        busy: sending,
        title: tooLarge ? t("files.mailTooLarge") : undefined,
      }}
    />
  )
}
