import { HugeiconsIcon } from "@hugeicons/react"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"

/**
 * "Profilim" sayfasının üç sekmesinin PAYLAŞTIĞI kabuk parçaları.
 *
 * Ayrı bir dosyada, çünkü sekmeler ayrı dosyalarda: kart kenarı, ikon
 * karesi, kaş başlık ve rozet üç yerde de aynı olmak zorunda. Üçünde
 * elle tekrarlanan bir `rounded-2xl border` bir gün ikisinde kalırdı.
 *
 * Renk sözlüğü BURADA kapalı: `success` (var/onaylı), `warn` (dikkat),
 * `brand` (bilgi/rol), `muted` (yok/nötr). Dördü de token — sabit
 * emerald/amber yazılmıyor, çünkü sayfa hem koyu hem açık temada ve 16
 * palette birden yaşıyor.
 */

export function ProfileCard({ className, children }) {
  return (
    <section className={cn("rounded-2xl bg-muted/40 dark:bg-white/[0.04]", className)}>
      {children}
    </section>
  )
}

/** Kartın başlığı: ikon karesi + ad + altyazı, sağda isteğe bağlı eylem. */
export function CardHead({ icon, title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-start gap-3 border-b border-border/60 px-4 py-3.5 sm:gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft/60 text-brand-deep">
        <HugeiconsIcon icon={icon} className="size-[1.125rem]" strokeWidth={1.7} />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-[0.9375rem] font-semibold leading-tight tracking-tight">{title}</h2>
        {subtitle ? (
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}

/**
 * Kaş başlık. `lang` ŞART: CSS `text-transform` Türkçe'de "Maliyet
 * Merkezi" → "MALIYET MERKEZI" yazar (noktasız İ), o yüzden uppercase
 * taşıyan her eleman dilini söylemek zorunda.
 */
export function Eyebrow({ children, className }) {
  const { locale } = useLocale()
  return (
    <p
      lang={locale}
      className={cn(
        "text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70",
        className,
      )}
    >
      {children}
    </p>
  )
}

/** Kart içinde bir bölüm: kaş başlık + içerik, üstünde ince ayırıcı. */
export function Block({ label, hint, children, className }) {
  return (
    <div className={cn("space-y-3 px-5 py-4", className)}>
      {label ? (
        <div className="space-y-1">
          <Eyebrow>{label}</Eyebrow>
          {hint ? (
            <p className="text-[0.6875rem] leading-relaxed text-muted-foreground/70">{hint}</p>
          ) : null}
        </div>
      ) : null}
      {children}
    </div>
  )
}

/**
 * Seçilebilir kutu — tema, palet, dil, orb görünümü ve stüdyonun palet
 * ızgarası aynı imzayı kullanıyor.
 *
 * ⚠️ Bir dönem `PreferencesCard.jsx`te MODÜL YERELİYDİ ve stüdyo sekmesi
 * eklenirken kopyalanacaktı. Bu dosyanın var olma sebebi tam olarak o:
 * "üçünde elle tekrarlanan bir `rounded-2xl border` bir gün ikisinde
 * kalırdı."
 */
export function Choice({ selected, onClick, children, className, ariaLabel }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={ariaLabel}
      className={cn(
        "group flex min-h-11 items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-[0.8125rem] transition",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
        // ⚠️ SEÇİLİ KUTUNUN MÜREKKEBİ MARKA DEĞİL, `foreground` — ÖLÇÜLMÜŞ
        // DÜZELTME (2026-09-13). `text-brand-deep` marka zemininin üstünde
        // PALETE GÖRE düşüyor: açık temada Amber **3,05** · Sunset **4,16**
        // (canvas ile sRGB'ye çözülerek; `oklch()` computed değerini elle
        // ayrıştırmak bu depoda ölçümü iki kez yalancı yaptı). Koyu temada ise
        // `--brand-soft` çoğu palette AÇIK değerinde kalıyor ve `--brand-deep`
        // ile birlikte 1,01'e kadar düşüyordu.
        //
        // ⚠️ Bu kutu Tercihler'in tema · palet · dil seçicilerinde de
        // kullanılıyor, yani düzeltme MASKOT İŞİNİN DIŞINA taşıyor — bilinçli:
        // ölçülmüş bir AA ihlali ve seçili olduğunu zaten kenarlık, zemin,
        // `aria-pressed` ve kalınlık söylüyor. Renk dördüncü bir işaretti.
        selected
          ? "border-brand/50 bg-brand-soft/40 font-medium text-foreground shadow-sm dark:bg-brand/15"
          : "border-border bg-card text-foreground/80 hover:border-brand/30 hover:bg-foreground/[0.03]",
        className,
      )}
    >
      {children}
    </button>
  )
}

const PILL_TONE = {
  success: "bg-success/10 text-success",
  warn: "bg-warning/15 text-[var(--warning-foreground)] dark:text-warning",
  brand: "bg-brand-soft/60 text-brand-deep",
  muted: "border border-border bg-muted/40 text-muted-foreground",
}

/** Rozet: durum söyler, tıklanmaz. */
export function Pill({ tone = "muted", icon, children, className, title }) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.6875rem] font-medium leading-none",
        PILL_TONE[tone] ?? PILL_TONE.muted,
        className,
      )}
    >
      {icon ? <HugeiconsIcon icon={icon} className="size-3.5 shrink-0" strokeWidth={2} /> : null}
      {children}
    </span>
  )
}

/** Ham değerler (UPN, maliyet merkezi adı, rol kimliği) için mono etiket. */
export function CodeChip({ children, className, title }) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex max-w-full items-center rounded-md border border-border/70 bg-muted/40 px-2 py-1 font-mono text-[0.71875rem] leading-none break-all",
        className,
      )}
    >
      {children}
    </span>
  )
}
