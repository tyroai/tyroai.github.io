import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import BubbleChatIcon from "@hugeicons/core-free-icons/BubbleChatIcon"
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon"
import Link01Icon from "@hugeicons/core-free-icons/Link01Icon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import SmartPhone01Icon from "@hugeicons/core-free-icons/SmartPhone01Icon"
import Share08Icon from "@hugeicons/core-free-icons/Share08Icon"
import { ActionButton } from "./ActionButton"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useLocale } from "@/hooks/useLocale"
import { showResultToast } from "@/lib/refreshToast"
import { OneNoteMailDialog } from "./OneNoteMailDialog"
import { pageText, shareTeamsUrl, shareWhatsAppUrl } from "@/lib/onenote/onenoteShare"

const ITEM = "gap-2.5 pointer-coarse:min-h-11"

/**
 * Okuyucunun "Paylaş" menüsü (araç satırında Düzenle'nin ardından, simge + yazılı gri kapsül):
 * E-postayla gönder · Teams'te paylaş · WhatsApp'ta gönder · Bağlantıyı kopyala · Metni kopyala. Bağlantı gerektirenler `webUrl` yoksa
 * yok; metin gerektirenler içerik inmeden kapalı. Kanallar `lib/onenote/onenoteShare`.
 */
export function OneNoteShare({
  page,
  title,
  crumb,
  html,
  align = "end",
  iconOnly = false,
  className,
}) {
  const { t } = useLocale()
  const [mailOpen, setMailOpen] = useState(false)
  const info = { title, crumb, webUrl: page.webUrl }
  const teams = shareTeamsUrl(info)
  const copy = async (value, done) => {
    try {
      await navigator.clipboard.writeText(value)
      showResultToast({ title: done })
    } catch {
      showResultToast({ state: "error", title: t("onenote.share.copyFailed") })
    }
  }
  const icon = (glyph) => <HugeiconsIcon icon={glyph} strokeWidth={1.8} aria-hidden="true" />
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {/* Diğer araç düğmeleriyle aynı gri kapsül: simge + yazı (dar şeritte yalnız simge). */}
          <ActionButton
            tone="soft"
            iconOnly={iconOnly}
            aria-label={t("onenote.share.label")}
            title={t("onenote.share.label")}
            className={className}
          >
            <HugeiconsIcon icon={Share08Icon} strokeWidth={2} aria-hidden="true" />
            {!iconOnly && t("onenote.share.label")}
          </ActionButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align={align} className="min-w-56">
          {/* Notun kendisi biçimiyle postanın gövdesine girer (bağlantı değil: alıcının deftere erişimi yok). */}
          <DropdownMenuItem disabled={!html} className={ITEM} onSelect={() => setMailOpen(true)}>
            {icon(Mail01Icon)}
            {t("onenote.share.mail")}
          </DropdownMenuItem>
          {teams && (
            <DropdownMenuItem asChild className={ITEM}>
              <a href={teams} target="_blank" rel="noopener noreferrer">
                {icon(BubbleChatIcon)}
                {t("onenote.share.teams")}
              </a>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem asChild disabled={!html} className={ITEM}>
            <a href={shareWhatsAppUrl(info, html, t)} target="_blank" rel="noopener noreferrer">
              {icon(SmartPhone01Icon)}
              {t("onenote.share.whatsapp")}
            </a>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {page.webUrl && (
            <DropdownMenuItem
              className={ITEM}
              onSelect={() => copy(page.webUrl, t("onenote.share.linkCopied"))}
            >
              {icon(Link01Icon)}
              {t("onenote.share.copyLink")}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            disabled={!html}
            className={ITEM}
            onSelect={() => copy(pageText(html), t("onenote.share.textCopied"))}
          >
            {icon(Copy01Icon)}
            {t("onenote.share.copyText")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <OneNoteMailDialog
        open={mailOpen}
        onClose={() => setMailOpen(false)}
        title={title}
        crumb={crumb}
        html={html}
      />
    </>
  )
}
