import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { useLocale } from "@/hooks/useLocale"
import "@/lib/i18n/selfService"
import { range } from "../../kinds"

function Sep() {
  return (
    <HugeiconsIcon
      icon={ArrowRight01Icon}
      aria-hidden="true"
      strokeWidth={2}
      className="rw-crumb-sep"
    />
  )
}

/**
 * Kayıt penceresinin (ve telefon çekmecesinin) başlığı, kaydın yolu olarak: "Self Servis › Masraf
 * raporu › TYIK-062202". Son parça kaydı ayırt eder: numara; izinde numara yok, tarih aralığı.
 */
export function RecordCrumb({ record }) {
  const { t, locale } = useLocale()
  const here = record.kind === "leave" ? range(record.start, record.end, locale) : record.number
  return (
    <span className="rw-crumb">
      <span className="rw-crumb-part rw-crumb-root">{t("nav.selfService")}</span>
      <Sep />
      <span className="rw-crumb-part">{t(`selfService.detail.kind.${record.kind}`)}</span>
      {here && here !== "—" && (
        <>
          <Sep />
          <span className="rw-crumb-here">{here}</span>
        </>
      )}
    </span>
  )
}
