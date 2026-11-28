import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { useLocale } from "@/hooks/useLocale"

/**
 * Kart altlığı: üstte güncellik satırı (`meta`), altında KISA notlar (`notes`, bir satırı geçmez),
 * uzun yöntem ve uyarılar "Bu rakamlar hakkında" açılırında (`more`, varsayılan kapalı).
 * Her not düğüm ya da metindir; boş olanlar atılır, hepsi boşsa açılır hiç çizilmez.
 */
export function CardFoot({ meta, notes = [], more = [] }) {
  const { t } = useLocale()
  const short = notes.filter(Boolean)
  const long = more.filter(Boolean)
  return (
    <>
      {meta}
      {short.map((note, i) => (
        <p key={i}>{note}</p>
      ))}
      {long.length ? (
        <details className="cbot-more">
          <summary>
            <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2.25} />
            {t("cbot.foot.more")}
          </summary>
          <div>
            {long.map((note, i) => (
              <p key={i}>{note}</p>
            ))}
          </div>
        </details>
      ) : null}
    </>
  )
}
