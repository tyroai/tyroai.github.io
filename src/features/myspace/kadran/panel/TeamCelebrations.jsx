import { HugeiconsIcon } from "@hugeicons/react"
import BirthdayCakeIcon from "@hugeicons/core-free-icons/BirthdayCakeIcon"
import Award01Icon from "@hugeicons/core-free-icons/Award01Icon"
import { useLocale } from "@/hooks/useLocale"
import { getNumberFormat } from "@/lib/intl-cache"
import { celebrateMessage, firstName, teamsChat } from "@/lib/celebrate"
import { useCircleCelebrations } from "../../hooks/useCircleCelebrations"

const MAX = 3

/**
 * Özet'te "Bugün ekipte": ekip ve departmandan bugün doğum günü ya da iş yılı olanlar, her biri
 * Kutla ile (Teams'te kişi kartının hazır tebrik mesajı açılır; gönderen kişinin kendisi).
 */
export function TeamCelebrations() {
  const { t, locale } = useLocale()
  const people = useCircleCelebrations()
  if (!people.length) return null
  const nf = getNumberFormat(locale)
  const meta = (p) =>
    p.kind === "birthday"
      ? t("kadran.cel.birthday")
      : Number.isFinite(p.years) && p.years > 0
        ? t("kadran.cel.years", { n: nf.format(p.years) })
        : t("kadran.cel.work")
  const open = (p) => {
    const name = firstName(p.name)
    window.open(
      teamsChat(p.mail, celebrateMessage(t, { kind: p.kind, name, years: p.years })),
      "_blank",
      "noopener,noreferrer",
    )
  }
  return (
    <div className="kd-cel">
      <span className="kd-eyebrow">{t("kadran.cel.eyebrow")}</span>
      <ul className="kd-sugl">
        {people.slice(0, MAX).map((p) => (
          <li key={`${p.kind}:${p.mail}`} className="kd-sl-row" data-kind="cel">
            <span className="kd-cel-ic" aria-hidden="true">
              <HugeiconsIcon
                icon={p.kind === "birthday" ? BirthdayCakeIcon : Award01Icon}
                size={15}
                strokeWidth={1.8}
              />
            </span>
            <span className="kd-main">
              <b>{p.name}</b>
              <span data-private="">{meta(p)}</span>
            </span>
            {p.mail && (
              <span className="kd-row-act">
                <button
                  type="button"
                  className="kd-soft kd-press"
                  title={t("kadran.cel.tip", { name: firstName(p.name) })}
                  onClick={() => open(p)}
                >
                  {t("myspace.help.cel.celebrate")}
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
      {people.length > MAX && (
        <span className="kd-up-more">
          {t("kadran.cel.more", { n: nf.format(people.length - MAX) })}
        </span>
      )}
    </div>
  )
}
