import { useId, useRef } from "react"
import { LayoutGroup, motion, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"
import { isRtl, rovingIndex } from "./layoutKit"

const GLIDE = { type: "spring", visualDuration: 0.36, bounce: 0.12 }
const STILL = { duration: 0 }

/**
 * Sade metin sekmeleri (tür süzgeci): altı çizili seçim, kutu ve hap yok; seçili sekmenin altındaki
 * çizgi kayar (hareketi azalt tercihinde atlar). Tek süzgeç: `group` + `aria-pressed`. Yalnız
 * seçili seçenek sekme durağı; oklar · Home · End seçimi değiştirir (sağdan sola dilde ters).
 * `fill`: seçenekler eşit en (telefon). `size`: "sm" · "md".
 *
 * @param {{ value: string, label: import("react").ReactNode }[]} p.options
 */
export function TextTabs({ options, value, onChange, label, fill = false, size = "md", className }) {
  const group = useId()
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
        "flex min-w-0 items-stretch overflow-x-auto [scrollbar-width:none]",
        size === "sm" ? "gap-4" : "gap-6",
        fill && "gap-0",
        className,
      )}
    >
      <LayoutGroup id={group}>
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
                "relative inline-flex min-w-0 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 [@media(pointer:coarse)]:min-h-11",
                size === "sm" ? "h-8 text-[0.8125rem]" : "h-11 text-[0.875rem]",
                // Seçili olmayan yazı da AA: soluk gri değil, yazı renginin %65'i.
                on ? "text-foreground" : "text-foreground/65 hover:text-foreground",
                fill && "flex-1 shrink px-1",
              )}
            >
              <span className="truncate">{o.label}</span>
              {on && (
                <motion.span
                  layoutId="whatsnew-underline"
                  aria-hidden="true"
                  transition={reduce ? STILL : GLIDE}
                  className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-brand"
                />
              )}
            </button>
          )
        })}
      </LayoutGroup>
    </div>
  )
}
