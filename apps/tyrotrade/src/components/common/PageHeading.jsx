import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"

/** Marka noktalı kaş: büyük harfli, bu yüzden `lang` şart (Türkçe i/İ). */
function Eyebrow({ children, className }) {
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

/**
 * Sayfa başlığı: marka noktalı kaş, altında `h1`, istenirse tek satır açıklama ve sağda (dar kapta
 * altta) eylemler.
 */
export function PageHeading({ eyebrow, title, description, actions, id, className }) {
  return (
    <header className={cn("flex flex-wrap items-end gap-x-6 gap-y-3", className)}>
      <div className="min-w-0 flex-1">
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <h1
          id={id}
          className="mt-2 text-[1.5rem] font-semibold leading-tight tracking-[-0.02em] [overflow-wrap:anywhere] sm:text-[1.75rem]"
        >
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-[60ch] text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  )
}
