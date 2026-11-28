import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import AiChat02Icon from "@hugeicons/core-free-icons/AiChat02Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { PwaInstallButton } from "@/components/common/PwaInstallButton"
import { useLocale } from "@/hooks/useLocale"
import { SUPPORT_ID } from "./helpContent"

const ROW =
  "flex min-h-12 items-center gap-3 px-4 py-3 outline-none transition first:rounded-t-2xl last:rounded-b-2xl hover:bg-background/70 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40 dark:hover:bg-white/[0.04] [@media(pointer:coarse)]:min-h-14"

/** Satır: ikon, ad, değer ve ok; `to` ise uygulama içi, `href` ise dış bağlantı. */
function SupportRow({ icon, title, value, to, href, external }) {
  const inner = (
    <>
      <HugeiconsIcon
        icon={icon}
        aria-hidden="true"
        className="size-4 shrink-0 text-muted-foreground"
        strokeWidth={1.8}
      />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium leading-snug">{title}</span>
        <span className="block truncate text-[0.8125rem] text-muted-foreground">{value}</span>
      </span>
      <HugeiconsIcon
        icon={ArrowRight01Icon}
        aria-hidden="true"
        className="size-4 shrink-0 text-muted-foreground/60 rtl:rotate-180"
      />
    </>
  )
  if (to) {
    return (
      <Link to={to} className={ROW}>
        {inner}
      </Link>
    )
  }
  return (
    <a href={href} className={ROW} {...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}>
      {inner}
    </a>
  )
}

/**
 * Destek merdiveni: kendin bul → asistana sor. (Destek e-postası ve Teams satırı istek üzerine
 * kaldırıldı.) Aramadan HİÇ etkilenmez: cevabı
 * bulamayanın gideceği yer filtrelenip gizlenemez. Kurulum kartı kendi kendini gizler.
 */
export function HelpSupport() {
  const { t } = useLocale()
  return (
    <section id={SUPPORT_ID} aria-labelledby="help-support-title" className="scroll-mt-28 space-y-3">
      <div className="min-w-0">
        <h2
          id="help-support-title"
          tabIndex={-1}
          className="text-base font-semibold tracking-tight outline-none"
        >
          {t("help.sections.support")}
        </h2>
        <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">
          {t("help.sections.supportSubtitle")}
        </p>
      </div>
      <ul className="divide-y divide-border/60 rounded-2xl bg-muted/40 dark:bg-white/[0.04]">
        <li>
          <SupportRow
            icon={AiChat02Icon}
            title={t("help.support.assistant.title")}
            value={t("help.support.assistant.value")}
            to="/chat"
          />
        </li>
      </ul>
      <PwaInstallButton />
    </section>
  )
}
