import { useRef } from "react"
import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { GROUPS, SECTIONS } from "./sections"
import { GROUP_LABEL } from "./rows"

/**
 * Masaüstü bölüm menüsü (solda dikey). Seçili satır kenar çubuğunun seçili diliyle: zemin +
 * marka mürekkebi + ince çizgi. Bağlantılar `replace`; yukarı/aşağı oklar odağı taşır.
 */
export function SectionNav({ current, hrefFor }) {
  const { t, locale } = useLocale()
  const refs = useRef([])

  function onKeyDown(event, index) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const last = SECTIONS.length - 1
    let next = -1
    if (event.key === "ArrowDown") next = index === last ? 0 : index + 1
    else if (event.key === "ArrowUp") next = index === 0 ? last : index - 1
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = last
    if (next < 0) return
    event.preventDefault()
    refs.current[next]?.focus()
  }

  return (
    <nav aria-label={t("profile.hub.nav")} className="space-y-5">
      {GROUPS.map((group) => (
        <div key={group.id} className="space-y-1">
          <p lang={locale} className={cn(GROUP_LABEL, "px-3 pb-1")}>
            {t(group.labelKey)}
          </p>
          <ul className="space-y-0.5">
            {SECTIONS.filter((s) => s.group === group.id).map((section) => {
              const index = SECTIONS.indexOf(section)
              const active = section.id === current
              return (
                <li key={section.id} className="relative">
                  {active ? (
                    <span
                      aria-hidden="true"
                      className="absolute start-0 top-1/2 h-5 w-[0.1875rem] -translate-y-1/2 rounded-e-full bg-brand"
                    />
                  ) : null}
                  <Link
                    ref={(el) => {
                      refs.current[index] = el
                    }}
                    to={hrefFor(section.id)}
                    replace
                    aria-current={active ? "page" : undefined}
                    onKeyDown={(e) => onKeyDown(e, index)}
                    className={cn(
                      "flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm outline-none transition-colors pointer-coarse:h-11",
                      "focus-visible:ring-2 focus-visible:ring-ring/60",
                      active
                        ? "bg-sidebar-accent font-semibold text-brand-ink"
                        : "text-foreground/80 hover:bg-foreground/[0.04] hover:text-foreground",
                    )}
                  >
                    <HugeiconsIcon
                      icon={section.icon}
                      className={cn("size-[1.125rem] shrink-0", active ? "text-brand" : "text-muted-foreground")}
                      strokeWidth={1.8}
                    />
                    <span className="truncate">{t(section.labelKey)}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}
