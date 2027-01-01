import { HugeiconsIcon } from "@hugeicons/react"
import TranslateIcon from "@hugeicons/core-free-icons/TranslateIcon"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import Loading03Icon from "@hugeicons/core-free-icons/Loading03Icon"
import { toast } from "sonner"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useLocale } from "@/hooks/useLocale"
import { LOCALES } from "@/providers/LocaleProvider"
import "./ticketTranslate.css"

/**
 * Talep penceresinin "Çevir"i — bölünmüş kapsül: solda Çevir (çevrilmişse Orijinal), sağda çeviri
 * dilinin kodu (TR, EN…; sitenin dilleri, varsayılan Türkçe). Dil seçmek o dile hemen çevirir.
 * `tr`: `useTicketTranslation`ın dönüşü; `disabled`: notlar henüz gelmedi.
 */
export function TicketTranslate({ tr, disabled = false }) {
  const { t } = useLocale()
  const working = tr.status === "working"
  const langName = (code) => t(`locale.${code}`)

  async function run(lang) {
    const status = await tr.translate(lang)
    if (status === "unsupported")
      toast.info(t("tibot.translate.pairMissing", { lang: langName(lang) }))
    else if (status === "error") toast.error(t("tibot.translate.failed"))
  }

  const label = working
    ? tr.progress != null
      ? t("tibot.translate.downloading", { pct: Math.round(tr.progress * 100) })
      : t("tibot.translate.working")
    : tr.on
      ? t("tibot.translate.original")
      : t("tibot.translate.action")

  return (
    <div role="group" aria-label={t("tibot.translate.group")} className="tb-tx">
      <button
        type="button"
        className="tb-tx-main"
        aria-pressed={tr.on}
        aria-busy={working || undefined}
        disabled={disabled || working}
        onClick={() => (tr.on ? tr.showOriginal() : run(tr.target))}
      >
        <HugeiconsIcon
          icon={working ? Loading03Icon : TranslateIcon}
          aria-hidden="true"
          strokeWidth={1.8}
          className={working ? "tb-tx-spin" : undefined}
        />
        <span aria-live="polite">{label}</span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild disabled={disabled}>
          <button
            type="button"
            className="tb-tx-lang"
            aria-label={`${t("tibot.translate.language")}: ${langName(tr.target)}`}
          >
            <span>{tr.target.toUpperCase()}</span>
            <HugeiconsIcon icon={ArrowDown01Icon} aria-hidden="true" strokeWidth={2} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuRadioGroup value={tr.target} onValueChange={run}>
            {LOCALES.map((code) => (
              <DropdownMenuRadioItem key={code} value={code} lang={code}>
                {langName(code)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
