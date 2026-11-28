import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { FaqItem } from "./HelpFaq"
import { Highlight } from "./Highlight"
import { PAGES_ID, pageDomId } from "./helpContent"

const GROUP_TITLE = "text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-muted-foreground"
const ROW =
  "flex min-h-12 w-full items-start gap-3 px-4 py-3 text-start outline-none transition [@media(pointer:coarse)]:min-h-14"
const ACTIVE =
  "hover:bg-background/70 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40 dark:hover:bg-white/[0.04]"
const OPEN_LINK =
  "relative -ms-2 inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs text-muted-foreground transition hover:bg-foreground/[0.05] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 [@media(pointer:coarse)]:h-10 [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:-inset-1"

/**
 * Sayfa sayfa kılavuz: her sayfa bir blok (ad + "burada ne yapabilirsin"), açılınca sayfaya
 * bağlantı ve o sayfada gelen sorular. Gezinmede bloklar kapalı gelir ("en az ile en çok");
 * aramada eşleşen sayfa HEP açık ve yalnız eşleşen sorular görünür. `entries`: `{ page, hit,
 * faq }` — süzme sayfada yapılır.
 */
export function HelpPages({
  entries,
  heading,
  searching,
  terms,
  expanded,
  onTogglePage,
  isOpen,
  onToggle,
  canOpen,
}) {
  return (
    <section id={PAGES_ID} aria-labelledby={`${PAGES_ID}-title`} className="scroll-mt-28 space-y-3">
      {/* tabIndex -1: menüden gelen kaydırma odağı başlığa taşır (klavyeyle gelen yerini kaybetmesin). */}
      <h2
        id={`${PAGES_ID}-title`}
        tabIndex={-1}
        className="text-base font-semibold tracking-tight outline-none"
      >
        {heading}
      </h2>
      <div className="space-y-2">
        {entries.map(({ page, faq }) => (
          <PageBlock
            key={page.id}
            page={page}
            faq={faq}
            open={searching || expanded(page.id)}
            fixed={searching}
            terms={terms}
            onToggle={() => onTogglePage(page.id)}
            isOpen={isOpen}
            onToggleFaq={onToggle}
            canOpen={canOpen}
          />
        ))}
      </div>
    </section>
  )
}

function PageBlock({ page, faq, open, fixed, terms, onToggle, isOpen, onToggleFaq, canOpen }) {
  const { t, locale } = useLocale()
  const id = pageDomId(page.id)
  const route = page.to && canOpen(page.to) ? page.to : null
  // Açılacak bir şeyi olmayan sayfa (bağlantısız, sorusuz) düz satırdır: ok vaat etmez.
  const expandable = Boolean(route) || faq.length > 0
  const flat = fixed || !expandable
  const head = (
    <>
      <HugeiconsIcon
        icon={page.icon}
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
        strokeWidth={1.8}
      />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium leading-snug">
          <Highlight text={t(page.titleKey)} terms={terms} />
        </span>
        <span
          className={cn(
            "mt-0.5 block text-[0.8125rem] font-normal leading-relaxed text-muted-foreground",
            !open && "line-clamp-2 @2xl/help:line-clamp-none",
          )}
        >
          <Highlight text={t(`help.guides.${page.id}.body`)} terms={terms} />
        </span>
      </span>
      {flat ? null : (
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          aria-hidden="true"
          className={cn(
            "mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180",
          )}
          strokeWidth={2}
        />
      )}
    </>
  )
  return (
    <article id={id} className="scroll-mt-28 rounded-2xl bg-muted/40 dark:bg-white/[0.04]">
      <h3 tabIndex={-1} className="rounded-2xl outline-none">
        {flat ? (
          <span className={cn(ROW, "rounded-2xl")}>{head}</span>
        ) : (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`${id}-body`}
            onClick={onToggle}
            className={cn(ROW, ACTIVE, "rounded-2xl")}
          >
            {head}
          </button>
        )}
      </h3>
      {open && expandable ? (
        <div id={`${id}-body`} className="border-t border-border/60 pb-1.5">
          {route ? (
            <div className="px-4 pt-2">
              <Link to={route} className={OPEN_LINK}>
                {t("help.open")}
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  aria-hidden="true"
                  className="size-3.5 rtl:rotate-180"
                  strokeWidth={1.9}
                />
              </Link>
            </div>
          ) : null}
          {faq.length ? (
            <>
              <h4 lang={locale} className={cn(GROUP_TITLE, "px-4 pb-1 pt-3")}>
                {t("help.group.faq")}
              </h4>
              <div className="divide-y divide-border/60">
                {faq.map((f) => {
                  // Bağlantı sorunun gittiği yere (ör. q1 Sefer Takibi'nde durur, Projeler'e gider).
                  const dest = f.to ?? page.to
                  return (
                    <FaqItem
                      key={f.n}
                      n={f.n}
                      open={isOpen(f.n)}
                      onToggle={() => onToggleFaq(f.n)}
                      terms={terms}
                      to={dest && canOpen(dest) ? dest : null}
                    />
                  )
                })}
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}
