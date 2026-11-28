import { useMemo, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { RecipientField } from "@/components/common/RecipientField"
import { useRecentPeople } from "@/hooks/useRecentPeople"
import { useLocale } from "@/hooks/useLocale"
import { buildTeamsChatLink, teamsRecipients } from "@/lib/teamsShare"
import { TeamsLogo } from "./TeamsGlyph"
import { toast } from "sonner"

/**
 * "Teams'te gönder" kutusu — alıcı seçimi + derin bağlantı.
 *
 * Kuralın tamamı `lib/teamsShare.js`te yazılı (neden alıcı BURADA
 * seçiliyor, neden mesaj kendiliğinden gitmiyor, 2048 tavanı).
 *
 * ⚠️ **SEÇİCİ KOPYALANMADI**: `RecipientField` + `useRecentPeople`, uyarı
 * postasının kutusunun kullandığı tarifin aynısı. İkinci bir kopya zamanla
 * iki farklı davranışa dönerdi (o dosyanın kendi yorumu).
 *
 * ⚠️ **PENCERE TIKLAMA JESTİNİN İÇİNDE AÇILIR.** Uzun mesajda panoya yazma
 * `await` edilseydi tarayıcı pencereyi "kullanıcı istemedi" sayıp
 * engellerdi — WhatsApp düğmesinde bir kez ölçülmüş tuzak.
 */
export default function TeamsShareDialog({ text, onClose }) {
  const { t } = useLocale()
  const suggestions = useRecentPeople(true)
  const [to, setTo] = useState([])

  const addresses = useMemo(() => teamsRecipients(to), [to])
  const unresolved = useMemo(() => to.filter((p) => !p.address).map((p) => p.name), [to])

  function open() {
    const { url, truncated } = buildTeamsChatLink(addresses, text)
    if (truncated) {
      // Pano sözü BEKLENMEZ (bkz. yukarıdaki not); başarısız olursa sessiz
      // kalmaz, kullanıcı yine kopyalayabilsin diye toast düşer.
      navigator.clipboard
        ?.writeText(text)
        .then(() => toast.success(t("chat.message.teams.copied")))
        .catch(() => toast.error(t("chat.message.copyFailed")))
    }
    window.open(url, "_blank", "noopener")
    onClose()
  }

  return (
    <DialogContent
      showCloseButton={false}
      size="md"
      className="gap-0"
    >
      <div className="flex items-start gap-3 border-b border-border/60 pb-3">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-xl bg-foreground/[0.04] ring-1 ring-foreground/10"
        >
          <TeamsLogo className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <DialogTitle className="truncate text-[0.875rem] font-semibold leading-tight">
            {t("chat.message.teams.title")}
          </DialogTitle>
          <DialogDescription className="mt-0.5 text-[0.71875rem] leading-tight">
            {t("chat.message.teams.desc")}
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
          id="teams-share-to"
          label={t("chat.message.teams.to")}
          value={to}
          onChange={setTo}
          suggestions={suggestions}
          placeholder={t("chat.message.teams.toPlaceholder")}
        />
        {/* Adı yazılıp adresi çözülemeyen kişi SESSİZCE düşmez: Teams UPN
            bekliyor ve bir adı UPN yerine yollamak kimseye açılmamak
            demek. */}
        {unresolved.length > 0 && (
          <p className="text-[0.71875rem] leading-snug text-warning">
            {t("chat.message.teams.needsAddress").replace("{names}", unresolved.join(", "))}
          </p>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-border/60 pt-3">
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
          {t("chat.message.teams.cancel")}
        </Button>
        <Button type="button" size="sm" disabled={addresses.length === 0} onClick={open}>
          {t("chat.message.teams.open")}
        </Button>
      </div>
    </DialogContent>
  )
}
