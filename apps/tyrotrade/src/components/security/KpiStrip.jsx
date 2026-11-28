import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { RING } from "./primitives"

// Ayraç ilkinden sonra, yüzeyin üst ve alt payında.
const TILE =
  "relative min-w-0 rounded-2xl px-4 py-3 text-start transition-colors [&:not(:first-child)]:before:absolute [&:not(:first-child)]:before:inset-y-3 [&:not(:first-child)]:before:start-0 [&:not(:first-child)]:before:w-px [&:not(:first-child)]:before:bg-border"
const SURFACE = "rounded-2xl bg-foreground/[0.028] dark:bg-foreground/[0.05]"

/**
 * Sakin özet şeridi: tek soluk yüzeyde beş ölçü, küçük büyük harfli ad, büyük değer, tek soluk
 * alt satır. Tıklanabilir olan ilgili merceğe götürür. Yalnız dikkat isteyen ölçü renk alır.
 * Telefonda tek satır özet düğmesi; dokununca aynı beş ölçü satır satır açılır.
 *
 * @param {{ key: string, label: string, value: string|number, hint: string, warn?: boolean, onClick?: () => void }[]} p.stats
 */
export function KpiStrip({ stats }) {
  const { t, locale } = useLocale()
  const [open, setOpen] = useState(false)
  return (
    <section aria-label={t("security.kpi.label")} className="shrink-0">
      <div className="@[560px]/sec:hidden">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={cn(
            SURFACE,
            "flex min-h-11 w-full items-center gap-2 px-4 text-start text-[0.8125rem]",
            RING,
          )}
        >
          <span className="flex h-5 min-w-0 flex-1 flex-wrap gap-x-1.5 overflow-hidden leading-5 tabular-nums text-foreground/70">
            {stats.map((s, i) => (
              <span key={s.key} className="whitespace-nowrap">
                {i > 0 && <span aria-hidden="true">· </span>}
                {s.label}{" "}
                <span className={cn(s.warn && "font-semibold text-warning")}>{s.value}</span>
              </span>
            ))}
          </span>
          <HugeiconsIcon
            icon={ArrowDown01Icon}
            className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
            strokeWidth={1.8}
          />
        </button>
        {open && (
          <ul className="mt-1.5 divide-y divide-border/60 overflow-hidden rounded-2xl bg-muted/40 dark:bg-white/[0.04]">
            {stats.map((s) => {
              const Row = s.onClick ? "button" : "div"
              return (
                <li key={s.key}>
                  <Row
                    type={s.onClick ? "button" : undefined}
                    onClick={s.onClick}
                    className={cn("flex min-h-14 w-full items-center gap-3 px-4 text-start", RING)}
                  >
                    <span className="min-w-0 flex-1 text-[0.8125rem]">{s.label}</span>
                    <span
                      className={cn(
                        "text-base font-semibold tabular-nums",
                        s.warn && "text-warning",
                      )}
                    >
                      {s.value}
                    </span>
                    {s.onClick && (
                      <HugeiconsIcon
                        icon={ArrowRight01Icon}
                        className="size-4 text-muted-foreground rtl:rotate-180"
                        strokeWidth={1.8}
                      />
                    )}
                  </Row>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div
        className={cn(
          SURFACE,
          "hidden grid-cols-5 @[560px]/sec:grid",
        )}
      >
        {stats.map((s) => {
          const Tile = s.onClick ? "button" : "div"
          return (
            <Tile
              key={s.key}
              type={s.onClick ? "button" : undefined}
              onClick={s.onClick}
              className={cn(TILE, s.onClick && "hover:bg-foreground/[0.03]", RING)}
            >
              <span
                lang={locale}
                className="block truncate text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-foreground/65"
              >
                {s.label}
              </span>
              <span
                className={cn(
                  "mt-1 block truncate text-[1.625rem] font-semibold leading-tight tabular-nums tracking-[-0.025em]",
                  s.warn && "text-warning",
                )}
              >
                {s.value}
              </span>
              <span className="mt-1 block min-h-[1.125rem] truncate text-[0.75rem] text-foreground/65 [@media(max-height:860px)]:hidden">
                {s.hint}
              </span>
            </Tile>
          )
        })}
      </div>
    </section>
  )
}
