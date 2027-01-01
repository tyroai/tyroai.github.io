import { Fragment } from "react"

export function PromptText({ text, ghost = false }) {
  const parts = String(text ?? "").split(/(\[[^\]]+\])/g)
  return (
    <>
      {parts.map((part, i) => {
        const slot = /^\[[^\]]+\]$/.test(part)
        if (ghost) {
          return (
            <span
              key={i}
              data-t={part}
              className={
                slot
                  ? "rounded bg-[color-mix(in_oklab,var(--tile-wipe-fg)_16%,transparent)] px-1 font-medium before:content-[attr(data-t)]"
                  : "before:content-[attr(data-t)]"
              }
            />
          )
        }
        return slot ? (
          <span key={i} className="rounded bg-brand/10 px-1 font-medium text-brand-ink">
            {part}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        )
      })}
    </>
  )
}
