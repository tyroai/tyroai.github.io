// ════════════════════════════════════════════════════════════════════════════
// ui — ortak yapı taşları (macOS / Apple HIG dili)
// ────────────────────────────────────────────────────────────────────────────
// Neden: her sayfa kendi düğmesini, istatistik kutusunu, arama kutusunu ve
// "gradyan şeritli" başlık kartını elle yazıyordu → boyutlar, boşluklar ve
// renkler sayfadan sayfaya kayıyordu. Planlama ve ayar sayfaları artık yalnızca
// bunları kullanıyor.
//
// Dil kuralları (Apple):
//  • BÜYÜK HARF etiket yok — cümle düzeni, 12px, ikincil gri.
//  • Süs çizgisi/gradyan yok; ayrım = ince çizgi (hairline) + çok hafif gölge.
//  • Tek düğme ailesi: 28/32px yükseklik, 7px köşe, basışta 0.97.
//  • Sayılar tabular-nums; değer büyük, etiket küçük.
//  • Renk yalnızca anlam taşır (durum, pazar); dolgulu renkli bant yok.
// ════════════════════════════════════════════════════════════════════════════

import { forwardRef, useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { Search, X, Loader2 } from 'lucide-react'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

// ── Surface ────────────────────────────────────────────────────────────────
/** Beyaz yüzey: hairline çerçeve + neredeyse görünmez gölge. Gradyan şerit yok. */
export function Surface({ className, children, as: Tag = 'section', ...rest }: {
  className?: string; children: ReactNode; as?: 'section' | 'div' | 'article'
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag
      className={cx('rounded-xl bg-card shadow-[0_0_0_1px_rgba(15,23,42,0.07),0_1px_2px_rgba(15,23,42,0.04)]', className)}
      {...rest}
    >
      {children}
    </Tag>
  )
}

// ── Button ─────────────────────────────────────────────────────────────────
type ButtonVariant = 'primary' | 'brand' | 'secondary' | 'ghost' | 'danger'
type ButtonSize = 'sm' | 'md'
const BTN_BASE =
  'inline-flex shrink-0 select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-[7px] font-medium ' +
  'transition-[background-color,box-shadow,color,transform] duration-150 ease-out active:scale-[0.97] ' +
  'disabled:pointer-events-none disabled:opacity-45 pointer-coarse:h-11'
const BTN_SIZE: Record<ButtonSize, string> = {
  sm: 'h-7 px-2.5 text-[12.5px]',
  md: 'h-8 px-3 text-[13px]',
}
const BTN_VARIANT: Record<ButtonVariant, string> = {
  /** %10 — ekranın TEK ana eylemi (Kaydet, Kesinleştir, Hesapla…) */
  primary: 'bg-cta text-white shadow-[0_1px_1px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.14)] hover:bg-cta-hover',
  /** %30 — ana eylem başka yerdeyken güçlü ikincil eylem (lacivert dolgu) */
  brand: 'bg-primary text-primary-foreground shadow-[0_1px_1px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.12)] hover:bg-primary/92',
  secondary: 'bg-card text-foreground shadow-[0_0_0_1px_rgba(15,23,42,0.11),0_1px_1px_rgba(15,23,42,0.05)] hover:bg-zinc-50',
  ghost: 'text-foreground/80 hover:bg-black/[0.05] hover:text-foreground',
  danger: 'bg-card text-rose-600 shadow-[0_0_0_1px_rgba(15,23,42,0.11),0_1px_1px_rgba(15,23,42,0.05)] hover:bg-rose-50',
}
export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: ReactNode
  loading?: boolean
  /** Yalnız ikonlu düğme — kare; aria-label zorunlu */
  iconOnly?: boolean
  /** Telefonda (sm altı) yazı gizlenir, ikon kalır — eylem satırı tek satıra sığsın */
  compact?: boolean
}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', icon, loading, iconOnly, compact, className, children, type = 'button', ...rest }, ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx(BTN_BASE, BTN_SIZE[size], BTN_VARIANT[variant], iconOnly && (size === 'sm' ? 'w-7 px-0' : 'w-8 px-0') + ' pointer-coarse:w-11', compact && 'max-sm:w-11 max-sm:px-0', className)}
      {...rest}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2.2} aria-hidden="true" /> : icon}
      {compact ? <span className="max-sm:sr-only">{children}</span> : children}
    </button>
  )
})

// ── SearchField ────────────────────────────────────────────────────────────
/** macOS arama alanı: dolgulu gri, 32px, odakta yuvarlak halka (index.css). */
export function SearchField({ value, onChange, placeholder, className, label, ...rest }: {
  value: string; onChange: (v: string) => void; placeholder: string; className?: string; label?: string
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return (
    <label className={cx('flex h-8 min-w-0 items-center gap-2 rounded-[8px] bg-black/[0.045] px-2.5 transition-colors focus-within:bg-card pointer-coarse:h-11', className)}>
      <Search className="h-3.5 w-3.5 shrink-0 text-subtle-foreground" strokeWidth={2} aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label || placeholder}
        className="min-w-0 flex-1 border-0 bg-transparent text-[13px] text-foreground outline-none placeholder:text-subtle-foreground"
        {...rest}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Aramayı temizle"
          className="hit grid h-4 w-4 shrink-0 place-items-center rounded-full bg-black/25 text-white transition-colors hover:bg-black/40"
        >
          <X className="h-2.5 w-2.5" strokeWidth={3} />
        </button>
      )}
    </label>
  )
}

// ── Ton paleti (Apple sistem renkleri, açık zemin) ────────────────────────
export type Tone = 'blue' | 'indigo' | 'green' | 'orange' | 'violet' | 'teal' | 'slate'
/** İkon çipi: renkli yumuşak zemin + koyu ikon */
// 60-30-10: arayüz ikonları LACİVERT (marka, %30). 'orange' = forecast vurgusu
// (yalnız tahmin/AI ile ilgili öğeler, %10). 'green' / 'red' anlam rengi.
// Eski tonlar (blue/indigo/violet/teal/slate) geriye uyum için laciverte iner.
const BRAND_CHIP = 'bg-brand-soft text-primary'
const CHIP: Record<Tone, string> = {
  blue: BRAND_CHIP,
  indigo: BRAND_CHIP,
  violet: BRAND_CHIP,
  teal: BRAND_CHIP,
  slate: 'bg-black/[0.05] text-foreground/70',
  green: 'bg-[#e6f6ee] text-[#0f8a4f]',
  orange: 'bg-cta-soft text-cta',
}
/** Uygulama ikonu gibi dolgulu çip (başlık için) — tek renk ailesinde dikey gradyan */
const BRAND_ICON = 'from-[#2d5f9e] to-[#1e467a]'
const APP_ICON: Record<Tone, string> = {
  blue: BRAND_ICON,
  indigo: BRAND_ICON,
  violet: BRAND_ICON,
  teal: BRAND_ICON,
  slate: 'from-[#8e8e93] to-[#636366]',
  green: 'from-[#34c77b] to-[#0f8a4f]',
  orange: 'from-cta-tone to-cta',
}
const VALUE_TONE: Record<Tone | 'default', string> = {
  default: 'text-foreground', blue: 'text-foreground', indigo: 'text-foreground', slate: 'text-foreground',
  green: 'text-[#0f8a4f]', orange: 'text-[#d2560b]', violet: 'text-foreground', teal: 'text-foreground',
}

export function IconChip({ tone = 'slate', children, size = 28, className }: { tone?: Tone; children: ReactNode; size?: 24 | 28 | 32; className?: string }) {
  const dim = size === 24 ? 'h-6 w-6 rounded-md' : size === 28 ? 'h-7 w-7 rounded-lg' : 'h-8 w-8 rounded-lg'
  return <span aria-hidden="true" className={cx('grid shrink-0 place-items-center', dim, CHIP[tone], className)}>{children}</span>
}

// ── Stats ──────────────────────────────────────────────────────────────────
export type StatItem = {
  label: string
  value: ReactNode
  hint?: ReactNode
  /** Değerin rengi yalnız anlam taşıyorsa (pazar) — ikon çipi her zaman tonlu */
  tone?: Tone
  valueTone?: boolean
  icon?: ReactNode
}
/**
 * Özet karoları — her rakam kendi kartında (macOS widget'ı gibi): renkli ikon
 * çipi + etiket, altında büyük değer. Başlık kartından AYRI durur ki göz önce
 * başlığı, sonra rakamları, sonra listeyi okusun.
 */
export function StatTiles({ items, className }: { items: StatItem[]; className?: string }) {
  return (
    <dl className={cx('grid grid-cols-2 gap-3 lg:grid-cols-4', className)}>
      {items.map((s) => (
        <Surface as="div" key={s.label} className="min-w-0 px-4 py-3.5">
          <dt className="flex items-center gap-2">
            {s.icon && <IconChip tone={s.tone || 'slate'} size={24}>{s.icon}</IconChip>}
            <span className="truncate text-[12.5px] font-medium text-muted-foreground">{s.label}</span>
          </dt>
          <dd className={cx('mt-2 flex flex-wrap items-baseline gap-x-1.5 text-[20px] sm:text-[24px] font-semibold leading-none tracking-[-0.025em] tabular-nums', s.valueTone ? VALUE_TONE[s.tone || 'default'] : 'text-foreground')}>
            {s.value}
            {s.hint && <span className="text-[12px] font-medium tracking-normal text-subtle-foreground sm:text-[13px]">{s.hint}</span>}
          </dd>
        </Surface>
      ))}
    </dl>
  )
}
/** Eski adı — StatTiles ile aynı */
export const StatRow = StatTiles

// ── PageHeader ─────────────────────────────────────────────────────────────
/**
 * Bölüm başlığı kartı: [uygulama ikonu] Başlık / açıklama …… [eylemler].
 * Sayfa ADI üst çubukta; buradaki başlık İÇERİĞİ adlandırır (ör. "Ürün
 * maliyetleri", "Temmuz 2026 – Haziran 2027"). Özet karoları kartın altında
 * ayrı ızgarada; isteğe bağlı araç satırı (filtreler) kartın içinde altta.
 */
export function PageHeader({ icon, tone = 'blue', title, subtitle, meta, context, actions, stats, toolbar }: {
  icon?: ReactNode
  tone?: Tone
  title?: ReactNode
  subtitle?: ReactNode
  /** Başlığın yanında küçük bilgi (ör. "Salt okunur" rozeti) */
  meta?: ReactNode
  /** Eski kullanım: serbest içerik (title yerine) */
  context?: ReactNode
  actions?: ReactNode
  stats?: StatItem[]
  toolbar?: ReactNode
}) {
  return (
    <div className="space-y-3">
      <Surface>
        <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-3.5">
            {icon && (
              <span aria-hidden="true" className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-[11px] bg-gradient-to-b text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_1px_2px_rgba(15,23,42,0.15)]', APP_ICON[tone])}>
                {icon}
              </span>
            )}
            <div className="min-w-0 flex-1">
              {title ? (
                <>
                  <div className="flex min-w-0 items-center gap-2">
                    <h2 className="truncate text-[17px] font-semibold leading-tight tracking-[-0.015em] text-foreground">{title}</h2>
                    {meta}
                  </div>
                  {subtitle && <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{subtitle}</p>}
                </>
              ) : context}
            </div>
          </div>
          {actions && <Toolbar className="sm:justify-end">{actions}</Toolbar>}
        </div>
      </Surface>
      {stats && stats.length > 0 && <StatTiles items={stats} />}
      {/* Filtre satırı listeye ait: başlık → rakamlar → filtreler → liste sırası */}
      {toolbar && (
        <Surface as="div" className="flex flex-wrap items-center gap-3 px-4 py-2.5 sm:px-5">{toolbar}</Surface>
      )}
    </div>
  )
}

/**
 * İçerik kartının başlık şeridi: "Ürünler (10)" …… [arama / araçlar].
 * Kartın içinde en üstte; altındaki liste ile hairline ayrılır.
 */
export function SectionHeader({ title, count, children, className }: { title: ReactNode; count?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={cx('flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-black/[0.06] px-4 py-3 sm:px-5', className)}>
      <h3 className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em] text-foreground">
        {title}
        {count != null && <span className="rounded-full bg-black/[0.05] px-2 py-0.5 text-[12px] font-medium tabular-nums text-foreground/60">{count}</span>}
      </h3>
      {children && <div className="flex min-w-0 basis-full items-center gap-2 sm:ml-auto sm:basis-auto sm:justify-end">{children}</div>}
    </div>
  )
}

/**
 * Yan yana kontroller: tek satır, asla kırılmaz, hepsi 32px (h-8) hizasında.
 * Sığmazsa yatay kayar (kaydırma çubuğu gizli). Ayırıcı için <ToolbarDivider/>.
 */
export function Toolbar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx('-mx-1 flex min-w-0 flex-nowrap items-center gap-2 overflow-x-auto px-1 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', className)}>
      {children}
    </div>
  )
}
export function ToolbarDivider() {
  return <span aria-hidden="true" className="mx-0.5 h-5 w-px shrink-0 bg-black/10 max-sm:hidden" />
}

/** Yerel <select> — düğmelerle aynı 32px, aynı köşe ve çerçeve. */
export function Select({ className, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cx(
        'h-8 min-w-0 shrink-0 cursor-pointer appearance-none rounded-[7px] bg-card bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2710%27 height=%276%27 fill=%27none%27%3E%3Cpath d=%27M1 1l4 4 4-4%27 stroke=%27%2371717a%27 stroke-width=%271.6%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E")] bg-[length:10px_6px] bg-[right_10px_center] bg-no-repeat pl-2.5 pr-7 text-[13px] font-medium text-foreground',
        'shadow-[0_0_0_1px_rgba(15,23,42,0.11),0_1px_1px_rgba(15,23,42,0.05)] transition-colors hover:bg-zinc-50 pointer-coarse:h-11',
        className,
      )}
      {...rest}
    >
      {children}
    </select>
  )
}

// ── Badge ──────────────────────────────────────────────────────────────────
type BadgeTone = 'neutral' | 'blue' | 'green' | 'orange' | 'red' | 'violet'
const BADGE_TONE: Record<BadgeTone, string> = {
  neutral: 'bg-black/[0.05] text-foreground/70',
  blue: 'bg-blue-50 text-blue-700',
  green: 'bg-emerald-50 text-emerald-700',
  orange: 'bg-orange-50 text-orange-700',
  red: 'bg-rose-50 text-rose-700',
  violet: 'bg-violet-50 text-violet-700',
}
/** Hap etiket — cümle düzeni, büyük harf yok. */
export function Badge({ tone = 'neutral', children, className, title }: { tone?: BadgeTone; children: ReactNode; className?: string; title?: string }) {
  return (
    <span title={title} className={cx('inline-flex h-5 shrink-0 items-center gap-1 rounded-full px-2 text-[11.5px] font-medium leading-none', BADGE_TONE[tone], className)}>
      {children}
    </span>
  )
}

// ── Segmented control ──────────────────────────────────────────────────────
export function Segmented<T extends string>({ value, onChange, options, label, size = 'md' }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; label: string; size?: ButtonSize
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-[8px] bg-black/[0.05] p-0.5">
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cx(
              'rounded-[6px] px-3 font-medium transition-[background-color,color,box-shadow] duration-150 pointer-coarse:h-10',
              size === 'sm' ? 'h-6 text-[12px]' : 'h-7 text-[12.5px]',
              on ? 'bg-card text-foreground shadow-[0_0_0_0.5px_rgba(15,23,42,0.12),0_1px_2px_rgba(15,23,42,0.10)]' : 'text-foreground/65 hover:text-foreground',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

// ── Grouped list (System Settings tarzı) ───────────────────────────────────
/** Başlık YÜZEYİN DIŞINDA, satırlar tek yüzeyde hairline ile ayrılır. */
export function Group({ title, description, accessory, children, className }: {
  title?: ReactNode; description?: ReactNode; accessory?: ReactNode; children: ReactNode; className?: string
}) {
  const id = useId()
  return (
    <section aria-labelledby={title ? id : undefined} className={className}>
      {(title || accessory) && (
        <div className="mb-2 flex items-end gap-3 px-1">
          <div className="min-w-0 flex-1">
            {title && <h2 id={id} className="text-[13px] font-semibold text-foreground">{title}</h2>}
            {description && <p className="mt-0.5 text-[12px] text-muted-foreground">{description}</p>}
          </div>
          {accessory}
        </div>
      )}
      <Surface as="div" className="divide-y divide-black/[0.06] overflow-hidden">{children}</Surface>
    </section>
  )
}
/** Etiket solda, değer/kontrol sağda — tek satır. */
export function Row({ label, hint, children, className }: { label: ReactNode; hint?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={cx('flex min-h-11 items-center gap-4 px-4 py-2.5', className)}>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] text-foreground">{label}</div>
        {hint && <div className="mt-0.5 text-[12px] text-muted-foreground">{hint}</div>}
      </div>
      {children !== undefined && <div className="min-w-0 max-w-[60%] truncate text-right text-[13px] text-muted-foreground">{children}</div>}
    </div>
  )
}

// ── Empty / error state ────────────────────────────────────────────────────
export function EmptyState({ icon, title, message, action, tone = 'neutral' }: {
  icon?: ReactNode; title: string; message?: ReactNode; action?: ReactNode; tone?: 'neutral' | 'error'
}) {
  return (
    <Surface className="flex flex-col items-center px-6 py-14 text-center">
      {icon && (
        <span className={cx('mb-3 grid h-11 w-11 place-items-center rounded-full', tone === 'error' ? 'bg-rose-50 text-rose-600' : 'bg-black/[0.04] text-subtle-foreground')}>
          {icon}
        </span>
      )}
      <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-foreground">{title}</h3>
      {message && <p className="mt-1 max-w-md whitespace-pre-wrap break-words text-[13px] leading-relaxed text-muted-foreground">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </Surface>
  )
}

/** Yükleniyor: sessiz, ortada; metin tek satır. */
export function LoadingState({ label }: { label: string }) {
  return (
    <Surface className="flex items-center justify-center gap-2.5 px-6 py-14 text-[13px] text-muted-foreground" aria-live="polite">
      <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.2} aria-hidden="true" />
      {label}
    </Surface>
  )
}

/** Uyarı notu — sarı bant yerine ince, ikonlu satır. */
export function Notice({ tone = 'warning', children }: { tone?: 'warning' | 'info' | 'neutral'; children: ReactNode }) {
  return (
    <div className={cx('flex items-start gap-2.5 rounded-xl px-4 py-3 text-[12.5px] leading-relaxed',
      tone === 'warning' ? 'bg-amber-50 text-amber-900 shadow-[0_0_0_1px_rgba(217,119,6,0.15)]'
        : tone === 'info' ? 'bg-blue-50/70 text-blue-900 shadow-[0_0_0_1px_rgba(37,99,235,0.12)]'
          : 'bg-card text-foreground/80 shadow-[0_0_0_1px_rgba(15,23,42,0.08)]')}>
      {children}
    </div>
  )
}

/** Tablo başlık hücresi sınıfı — cümle düzeni, 12px, tek satır. */
export const TH = 'whitespace-nowrap px-3 py-2.5 text-[12px] font-semibold text-foreground/55'
