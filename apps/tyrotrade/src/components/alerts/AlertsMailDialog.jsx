import { useEffect, useMemo, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import SentIcon from "@hugeicons/core-free-icons/SentIcon"
import Shield01Icon from "@hugeicons/core-free-icons/Shield01Icon"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { RecipientField } from "@/components/common/RecipientField"
import { useRecentPeople } from "@/hooks/useRecentPeople"
import { useLocale } from "@/hooks/useLocale"
import { ownersOf, useCostCenterOwners } from "@/access/costCenterOwnersStore"
import { ownerRecipients, planDeliveries } from "@/lib/alertsMailPlan"
import { requestGraphScopes } from "@/lib/graph"
import { MAIL_SEND_SCOPES, unresolvedRecipients } from "@/lib/sendFileMail"
import { ALERTS } from "@/lib/alertsPolicy"
import {
  buildAlertsMailHtml,
  defaultAlertsSubject,
  formatComputedAt,
  loadMascotAttachment,
  monthLabelOf,
  sendAlertsMail,
} from "@/lib/alertsMail"
import { showResultToast } from "@/lib/refreshToast"
import "@/components/alerts/alerts.css"

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  UYARIYI E-POSTA İLE GÖNDER — kutu
 * ═══════════════════════════════════════════════════════════════════════
 *
 * ⚠️ **POSTAYI BİR İNSAN GÖNDERİR.** Bu, otomatik bildirimin yerine geçen
 * bir şey değil, ondan ÖNCEKİ adım: Mail.Send bu uygulamada delegated,
 * yani posta oturumu açık olan kişinin kutusundan çıkar. Gerekçenin
 * tamamı `src/lib/alertsMail.js` başında yazılı.
 *
 * ⚠️ **ALICI BOŞ BAŞLAR** (2026-09-17, istek üzerine: *"to boş olsun,
 * kişi yazıp seçecek"*). Bir tur varsayılan olarak GÖNDERENİN KENDİSİ
 * yazılıydı ve gerekçesi "önce kendine dene"ydi; kullanıcı alıcıyı kendi
 * seçmek istedi. Boş alıcı gönder düğmesini KAPALI tutar (`canSend`), yani
 * yanlışlıkla kendine giden bir posta da olmaz.
 *
 * ⚠️ **KUTU GÖVDEYİ DÜZENLETMEZ, NOT EKLETİR.** Gövde ekrandaki tablonun
 * kendisi ve elle düzenlenebilir olsaydı gönderilen rakam ekrandakinden
 * ayrışabilirdi. Kullanıcının yazdığı şey tablonun ÜSTÜNDE duran bir not.
 *
 * ⚠️ **KAPSAM KUTUDA DA YAZILI.** Tablo gönderenin yetkili olduğu
 * merkezlerle sınırlı; gönderen bunu postayı yollamadan ÖNCE bilmeli.
 */
export function AlertsMailDialog({ open, onClose, items, period, at }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      {open && <Body items={items} period={period} at={at} onClose={onClose} />}
    </Dialog>
  )
}

const MAIL_WIDTH = 640

function Body({ items, period, at, onClose }) {
  const { t, locale } = useLocale()
  const owners = useCostCenterOwners()
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const suggestions = useRecentPeople(true)
  const mailFrom = ALERTS.mailFrom
  const ownersOfCenter = (center) => ownersOf(owners, center)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const suggested = useMemo(() => ownerRecipients(items, ownersOfCenter), [items, owners])

  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  // "To" seçili merkezlerin sorumlularıyla dolu gelir; kişi dokunduktan sonra kendi listesi korunur.
  const [custom, setCustom] = useState(null)
  const to = custom ?? suggested.recipients
  const touched = custom !== null
  const [cc, setCc] = useState(() => {
    const addr = ALERTS.mailCc
    if (!addr) return []
    if (account?.username && account.username.toLowerCase() === addr.toLowerCase()) return []
    return [{ name: addr, address: addr }]
  })
  const [subject, setSubject] = useState(() => defaultAlertsSubject({ items, period, locale, t }))
  const [note, setNote] = useState("")
  const [mode, setMode] = useState("one")

  const canSend = to.length > 0 && subject.trim().length > 0 && !sending
  const deliveries = planDeliveries({ mode, to, items, ownersOfCenter })
  const total = items.reduce((sum, a) => sum + (a.overrunUsd || 0), 0)
  const usd = new Intl.NumberFormat(locale || "tr", { style: "currency", currency: "USD", maximumFractionDigits: 0 })
  const sentBy = mailFrom ? account?.name || account?.username || "" : ""
  const htmlFor = (rows, withMascot) =>
    buildAlertsMailHtml({
      items: rows,
      period,
      computedAt: formatComputedAt(at, locale),
      note,
      appUrl: typeof window !== "undefined" ? window.location.origin : "",
      withMascot,
      sentBy,
      ownerOf: (center) => ownersOfCenter(center).map((o) => o.name),
      locale,
      t,
    })
  // Önizleme gönderilecek HTML'in kendisidir (maskot eki hariç); ayrı teslimatta ilk alıcınınki.
  const preview = deliveries[0]
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const previewHtml = useMemo(() => htmlFor(preview.items, false), [preview.items, note, owners, locale, period, at])

  async function send() {
    const missing = unresolvedRecipients([...to, ...cc])
    if (missing.length) {
      setError(t("alerts.mail.needsAddress", { names: missing.join(", ") }))
      return
    }
    setError(null)
    setSending(true)
    const mascot = await loadMascotAttachment(typeof window !== "undefined" ? window.location.origin : "")
    let done = 0
    let failure = null
    for (const d of deliveries) {
      const payload = {
        to: d.to,
        cc,
        subject: subject.trim(),
        html: htmlFor(d.items, Boolean(mascot)),
        attachments: mascot ? [mascot] : [],
        from: mailFrom,
      }
      let res = await sendAlertsMail(instance, account, payload)
      if (!res.ok && res.reason === "denied") {
        const granted = await requestGraphScopes(instance, account, MAIL_SEND_SCOPES)
        if (granted) res = await sendAlertsMail(instance, account, payload)
      }
      if (!res.ok) {
        failure = res
        break
      }
      done += 1
    }
    setSending(false)
    if (!failure) {
      showResultToast({
        title: t("alerts.mail.sentTitle"),
        detail: t("alerts.mail.sentDetail", { to: to.map((p) => p.address || p.name).join(", "), n: items.length }),
      })
      onClose()
      return
    }
    const reason =
      failure.reason === "denied-shared"
        ? t("alerts.mail.deniedShared", { address: mailFrom })
        : failure.reason === "denied"
          ? t("alerts.mail.denied")
          : failure.reason === "no-recipient"
            ? t("alerts.mail.needsAddress", { names: to.map((p) => p.name).join(", ") })
            : // Graph'ın kendi cümlesi teşhis için tek kaynak: olduğu gibi.
              t("alerts.mail.failed", { detail: failure.detail || "" })
    // Ayrı teslimatta bir kısmı gitmiş olabilir: kaçının gittiği söylenir, taslak yerinde kalır.
    setError(deliveries.length > 1 ? t("alerts.mail.sentPartial", { ok: done, total: deliveries.length, detail: reason }) : reason)
  }

  // Posta 640 piksele göre dizilir; önizleme bölmesi daha darsa yatay kaydırma yerine küçültülür.
  const [frame, frameRef] = useState(null)
  const [scale, setScale] = useState(1)
  useEffect(() => {
    if (!frame) return undefined
    const ro = new ResizeObserver(([entry]) => setScale(Math.min(1, entry.contentRect.width / MAIL_WIDTH)))
    ro.observe(frame)
    return () => ro.disconnect()
  }, [frame])

  const onKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && canSend) {
      e.preventDefault()
      send()
    }
  }
  return (
    <DialogContent showCloseButton={false} size="xl" className="gap-0 p-0" onKeyDown={onKeyDown}>
      <div className="al al-dlg">
        <div className="al-form">
          <div className="al-dhead">
            <span className="ic" aria-hidden="true">
              <HugeiconsIcon icon={Mail01Icon} strokeWidth={1.8} />
            </span>
            <div className="al-sp">
              <DialogTitle asChild>
                <h2>{t("alerts.mail.title")}</h2>
              </DialogTitle>
              <DialogDescription asChild>
                <p className="al-num">
                  {t("alerts.mail.summary", { n: items.length, amount: usd.format(total), month: monthLabelOf(period, locale) })}
                </p>
              </DialogDescription>
            </div>
            <button type="button" className="al-x" aria-label={t("sheet.close")} onClick={onClose}>
              <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
            </button>
          </div>

          <div className="al-fld">
            <RecipientField
              id="alerts-mail-to"
              label={t("alerts.mail.to")}
              value={to}
              onChange={setCustom}
              suggestions={suggestions}
              placeholder={t("alerts.mail.toPlaceholder")}
              avatars
              action={
                suggested.recipients.length > 0 && (
                  <button type="button" className="al-textbtn" disabled={!touched} onClick={() => setCustom(null)}>
                    {t("alerts.mail.resetOwners")}
                  </button>
                )
              }
            />
            {suggested.recipients.length > 0 && <p className="al-hint">{t("alerts.mail.toHint")}</p>}
            {suggested.unowned.length > 0 && (
              <p className="al-hint" data-warn="">{t("alerts.mail.noOwnerHint", { names: suggested.unowned.join(", ") })}</p>
            )}
          </div>

          {to.length > 1 && (
            <div className="al-fld">
              <div className="al-lbl">
                <label id="alerts-mail-delivery">{t("alerts.mail.delivery")}</label>
              </div>
              <div className="al-seg" role="radiogroup" aria-labelledby="alerts-mail-delivery">
                {["one", "separate"].map((m) => (
                  <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}>
                    {t(m === "one" ? "alerts.mail.deliveryOne" : "alerts.mail.deliverySeparate")}
                  </button>
                ))}
              </div>
              <p className="al-hint">{t("alerts.mail.deliveryHint")}</p>
            </div>
          )}

          <div className="al-fld">
            <RecipientField
              id="alerts-mail-cc"
              label={t("alerts.mail.cc")}
              value={cc}
              onChange={setCc}
              suggestions={suggestions}
              placeholder={t("alerts.mail.ccPlaceholder")}
              avatars
            />
          </div>
          <div className="al-fld">
            <div className="al-lbl">
              <label htmlFor="alerts-mail-subject">{t("alerts.mail.subject")}</label>
            </div>
            <input id="alerts-mail-subject" className="al-box" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div className="al-fld">
            <div className="al-lbl">
              <label htmlFor="alerts-mail-note">{t("alerts.mail.noteLabel")}</label>
              <span>{t("alerts.mail.noteAside")}</span>
            </div>
            <textarea
              id="alerts-mail-note"
              className="al-box"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t("alerts.mail.notePlaceholder")}
            />
          </div>

          {error && <p role="alert" className="al-err">{error}</p>}

          <div className="al-ffoot">
            {/* Kim gönderiyor ve tablo neyi kapsıyor: gönderilmeden ÖNCE okunmalı, hover'a bırakılmaz. */}
            <div className="al-from">
              <HugeiconsIcon icon={Shield01Icon} strokeWidth={1.7} aria-hidden="true" />
              <span>{t(mailFrom ? "alerts.mail.senderNoteShared" : "alerts.mail.fromOwn", { address: mailFrom || account?.username || "—" })}</span>
            </div>
            <span className="al-kbd" style={{ justifySelf: "start" }}>⌘ Enter</span>
            <button type="button" className="al-cancel" onClick={onClose}>{t("alerts.mail.cancel")}</button>
            <button type="button" className="al-send" disabled={!canSend} onClick={send}>
              <HugeiconsIcon icon={SentIcon} strokeWidth={1.8} />
              {sending ? t("alerts.mail.sending") : t("alerts.mail.sendTo", { n: to.length })}
            </button>
          </div>
        </div>

        <div className="al-prev">
          <div className="al-cap">
            <span>{t("alerts.mail.preview")}</span>
            <span>{deliveries.length > 1 ? t("alerts.mail.previewFor", { name: preview.to[0]?.name ?? "" }) : t("alerts.mail.previewHint")}</span>
          </div>
          {/* Gelen kutusundaki görünüm: konu ve alıcılar; altında postanın kendisi, betik çalıştırmayan çerçevede. */}
          <div className="al-mail">
            <div className="hd">
              <b>{subject || "—"}</b>
              <span>{t("alerts.mail.previewTo", { names: preview.to.map((p) => p.name).join(", ") || "—" })}</span>
            </div>
            <div className="frame" ref={frameRef}>
              <iframe
                title={t("alerts.mail.preview")}
                sandbox=""
                srcDoc={previewHtml}
                style={{ width: MAIL_WIDTH, height: `${100 / scale}%`, transform: `scale(${scale})` }}
              />
            </div>
          </div>
        </div>
      </div>
    </DialogContent>
  )
}
