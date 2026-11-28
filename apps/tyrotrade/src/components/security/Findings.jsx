import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import Building03Icon from "@hugeicons/core-free-icons/Building03Icon"
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"
import { cn } from "@/lib/utils"
import { RING } from "./primitives"

/**
 * Bulgular şeridi: yolunda OLMAYAN şey önce okunur. Kapalıyken tek satır — bulguyu temsil eden
 * ikon + sayı rozetleri açmadan da "ne kadar" söyler; açılınca bulgu türleri ayraçlı satırlar,
 * her bulgu çipi kanıta götürür. Uyarı tonu yalnız GERÇEK bulguda (ad çokluğu bir nottur, soluk).
 * Şeridin `max-h` tavanı ile içindeki kaydırıcıyı flex bağlar (`min-h-0 flex-1`).
 */
export function Findings({ t, locale, ungranted, unverified, aliasCount, onSelectCenter, onSelectPerson }) {
  const [open, setOpen] = useState(false)
  if (ungranted.length === 0 && unverified.length === 0) {
    return (
      <div className="flex shrink-0 items-center gap-2.5 rounded-2xl bg-pl-pos/[0.07] px-4 py-3">
        <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-4 shrink-0 text-pl-pos" strokeWidth={1.9} />
        <p className="text-[0.8125rem] text-foreground/80">{t("security.findings.clean")}</p>
      </div>
    )
  }
  return (
    <section
      className={cn(
        "flex shrink-0 flex-col overflow-hidden rounded-2xl bg-warning/[0.07]",
        open && "max-h-[30dvh]",
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={cn(
          "flex min-h-11 w-full shrink-0 items-center gap-2 px-4 py-2.5 text-start transition-colors hover:bg-warning/[0.06] focus-visible:ring-inset",
          RING,
        )}
      >
        <HugeiconsIcon icon={Alert02Icon} className="size-4 shrink-0 text-warning" strokeWidth={1.9} />
        <span lang={locale} className="text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-warning">
          {t("security.findings.title")}
        </span>
        {!open && (
          <span className="ms-1 flex items-center gap-1.5">
            {ungranted.length > 0 && <FindingBadge icon={Building03Icon} count={ungranted.length} />}
            {unverified.length > 0 && <FindingBadge icon={UserGroupIcon} count={unverified.length} />}
            {aliasCount > 0 && <FindingBadge icon={Building03Icon} count={aliasCount} muted />}
          </span>
        )}
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          className={cn("ms-auto size-4 shrink-0 text-warning/70 transition-transform", open && "rotate-180")}
          strokeWidth={2}
        />
      </button>
      {open && (
        <div className="min-h-0 flex-1 divide-y divide-warning/15 overflow-y-auto overscroll-contain border-t border-warning/15">
          {ungranted.length > 0 && (
            <Finding
              title={t("security.findings.ungranted.title").replace("{n}", ungranted.length)}
              body={t("security.findings.ungranted.body")}
            >
              {ungranted.map((c) => (
                <Chip key={c.label} onClick={() => onSelectCenter(c.label)}>
                  {c.label}
                </Chip>
              ))}
            </Finding>
          )}
          {unverified.length > 0 && (
            <Finding
              title={t("security.findings.unverified.title").replace("{n}", unverified.length)}
              body={t("security.findings.unverified.body")}
            >
              {unverified.map((p) => (
                <Chip key={p.id} onClick={() => onSelectPerson(p.id)}>
                  {p.name}
                </Chip>
              ))}
            </Finding>
          )}
          {aliasCount > 0 && (
            <Finding
              title={t("security.findings.alias.title").replace("{n}", aliasCount)}
              body={t("security.findings.alias.body")}
            />
          )}
        </div>
      )}
    </section>
  )
}

function FindingBadge({ icon, count, muted = false }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-full px-1.5 text-[0.6875rem] font-semibold tabular-nums",
        muted ? "bg-foreground/[0.07] text-muted-foreground" : "bg-warning/[0.16] text-warning",
      )}
    >
      <HugeiconsIcon icon={icon} className="size-3" strokeWidth={2} />
      {count}
    </span>
  )
}

function Finding({ title, body, children }) {
  return (
    <div className="px-4 py-3">
      <p className="text-[0.8125rem] font-semibold">{title}</p>
      <p className="mt-0.5 text-[0.75rem] leading-relaxed text-muted-foreground">{body}</p>
      {children && <div className="mt-2 flex flex-wrap gap-1.5">{children}</div>}
    </div>
  )
}

function Chip({ children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-7 items-center rounded-full bg-background/80 px-2.5 text-[0.75rem] font-medium transition-colors hover:bg-background dark:bg-white/[0.08] dark:hover:bg-white/[0.12]",
        "[@media(pointer:coarse)]:h-9 [@media(pointer:coarse)]:px-3.5",
        RING,
      )}
    >
      {children}
    </button>
  )
}
