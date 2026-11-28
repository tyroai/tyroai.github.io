import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"

/** Kaş: marka noktası + küçük büyük harf. Büyük harfle basıldığı için `lang` şart (Türkçe "i"). */
function Eyebrow({ children }) {
  const { locale } = useLocale()
  return (
    <span
      lang={locale}
      className="inline-flex items-center gap-1.5 text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />
      {children}
    </span>
  )
}

/** Sayfa başlığı: kaş, `h1`, tek satır açıklama. */
export function PageHeading({ eyebrow, title, description, className }) {
  return (
    <header className={cn("min-w-0", className)}>
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <h1 className="mt-2 text-[1.5rem] font-semibold leading-tight tracking-[-0.02em] [overflow-wrap:anywhere] sm:text-[1.75rem]">
        {title}
      </h1>
      {description ? (
        <p className="mt-1.5 max-w-[60ch] text-sm text-muted-foreground">{description}</p>
      ) : null}
    </header>
  )
}
