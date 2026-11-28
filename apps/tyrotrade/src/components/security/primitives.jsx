import { useId, useRef } from "react"
import { LayoutGroup, motion, useReducedMotion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import { useLocale } from "@/hooks/useLocale"
import { personTone } from "@/lib/personTone"
import { isRtl, rovingIndex } from "@/lib/rovingKeys"
import { cn } from "@/lib/utils"

/** Odak halkası — sayfadaki tüm kontroller aynı halkayı taşır. */
export const RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"

/** Kaş: marka noktalı, küçük büyük harf. `lang` şart — Türkçede "i" → "I" olmasın. */
export function Eyebrow({ children, className }) {
  const { locale } = useLocale()
  return (
    <span
      lang={locale}
      className={cn(
        "inline-flex items-center gap-1.5 text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground",
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />
      {children}
    </span>
  )
}

/** Rozet — küçük yuvarlak etiket; ton yalnız anlamı olan durumlarda renk alır. */
export function Badge({ children, tone = "default" }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center rounded-full px-2 text-[0.6875rem] font-semibold",
        tone === "brand" && "bg-brand/[0.1] text-brand-ink",
        tone === "warn" && "bg-warning/[0.14] text-warning",
        tone === "default" && "bg-foreground/[0.07] text-foreground/70",
      )}
    >
      {children}
    </span>
  )
}

/**
 * Satırın kimlik işareti (tyro'nun listesi): kişide adın sabit tonunda baş harf dairesi
 * (`personTone`), öteki merceklerde soluk karede merceğin ikonu.
 */
export function Initials({ text, tone, icon, size = "md", className }) {
  const big = size === "lg"
  if (icon) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "grid shrink-0 place-items-center bg-muted text-muted-foreground dark:bg-white/[0.06]",
          big ? "size-14 rounded-2xl" : "size-8 rounded-[0.625rem]",
          className,
        )}
      >
        <HugeiconsIcon icon={icon} className={big ? "size-6" : "size-4"} strokeWidth={1.8} />
      </span>
    )
  }
  return (
    <span
      aria-hidden="true"
      style={personTone(tone ?? text ?? "")}
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-semibold",
        big ? "size-14 text-sm shadow-sm ring-2 ring-background" : "size-8 text-[0.6875rem]",
        className,
      )}
    >
      {text}
    </span>
  )
}

/** Arama kutusu (tyro'nun araç çubuğu): ince kenarlıklı kart yüzeyi; `/` odaklar, Esc temizler. */
export function SearchInput({ value, onChange, placeholder, className, inputRef }) {
  return (
    <span className={cn("relative min-w-0 flex-1", className)}>
      <HugeiconsIcon
        icon={Search01Icon}
        aria-hidden="true"
        className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground/60"
        strokeWidth={2}
      />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onChange("")}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cn(
          "no-ios-zoom h-9 w-full rounded-lg border border-border bg-card ps-8 pe-2.5 text-[0.8125rem] outline-none transition",
          "placeholder:text-muted-foreground/70 focus-visible:border-brand/40 focus-visible:ring-2 focus-visible:ring-brand/25",
          "[&::-webkit-search-cancel-button]:appearance-none [@media(pointer:coarse)]:h-11",
        )}
      />
    </span>
  )
}

const GLIDE = { type: "spring", visualDuration: 0.42, bounce: 0.16 }
const STILL = { duration: 0 }

/**
 * Bölmeli seçim (tyro'nun `SegmentedControl`ü): hap iz, seçili seçeneğin vurgusu kayar
 * (hareketi azalt tercihinde atlar). Yalnız seçili seçenek sekme durağı, oklar seçimi taşır.
 */
export function Segmented({ value, onChange, options, label, className }) {
  const id = useId()
  const reduce = useReducedMotion()
  const refs = useRef([])
  const at = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  )
  const onKeyDown = (e) => {
    const next = rovingIndex(e.key, at, options.length, isRtl(e.currentTarget))
    if (next < 0) return
    e.preventDefault()
    if (next !== at) onChange(options[next].value)
    refs.current[next]?.focus({ preventScroll: true })
  }
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "inline-flex min-w-0 max-w-full shrink-0 rounded-full bg-foreground/[0.06] p-0.5",
        className,
      )}
    >
      <LayoutGroup id={id}>
        <div className="isolate flex min-w-0 gap-0.5 overflow-x-auto rounded-full [scrollbar-width:none]">
          {options.map((o, i) => {
            const on = i === at
            return (
              <button
                key={o.value}
                ref={(el) => {
                  refs.current[i] = el
                }}
                type="button"
                aria-pressed={on}
                tabIndex={on ? 0 : -1}
                onClick={() => !on && onChange(o.value)}
                onKeyDown={onKeyDown}
                className={cn(
                  "relative inline-flex h-8 min-w-0 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40 [@media(pointer:coarse)]:h-11",
                  // Koyu temada hap zemine yakın: seçili durumu yazı farkı da taşısın.
                  on
                    ? "text-foreground"
                    : "text-foreground/70 hover:text-foreground dark:text-foreground/50 dark:hover:text-foreground",
                )}
              >
                {on && (
                  <motion.span
                    layoutId="segment"
                    aria-hidden="true"
                    transition={reduce ? STILL : GLIDE}
                    className="absolute inset-0 -z-10 rounded-full bg-card shadow-sm ring-1 ring-foreground/[0.06] dark:bg-foreground/20 dark:shadow-none"
                  />
                )}
                <span className="truncate">{o.label}</span>
              </button>
            )
          })}
        </div>
      </LayoutGroup>
    </div>
  )
}

/**
 * "Inset grouped" blok: küçük büyük harfli başlık (+ sayaç), altında soluk yüzeyde ayraçlı satırlar,
 * isteğe bağlı tek satır ipucu. `plain`: satırsız serbest gövde (çipler, notlar).
 */
export function InsetGroup({ title, count, hint, plain = false, children }) {
  const { locale } = useLocale()
  return (
    <section>
      <h3
        lang={locale}
        className="mb-2 flex items-center gap-2 px-1 text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-muted-foreground"
      >
        {title}
        {count !== undefined && (
          <span className="rounded-full bg-foreground/[0.07] px-1.5 text-[0.6875rem] font-semibold leading-5 tabular-nums tracking-normal text-foreground/70">
            {count}
          </span>
        )}
      </h3>
      {plain ? (
        <div className="space-y-2">{children}</div>
      ) : (
        <ul className="divide-y divide-border/60 overflow-hidden rounded-2xl bg-muted/40 dark:bg-white/[0.04]">
          {children}
        </ul>
      )}
      {hint ? <div className="mt-2 px-1">{hint}</div> : null}
    </section>
  )
}
