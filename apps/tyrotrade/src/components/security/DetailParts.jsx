import { Fragment, useCallback, useContext, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon"
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon"
import ShieldKeyIcon from "@hugeicons/core-free-icons/ShieldKeyIcon"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { DetailFrameContext } from "./detailContext"
import { Badge, Initials, InsetGroup, RING } from "./primitives"

const HEAD_BUTTON = cn(
  "grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground [@media(pointer:coarse)]:size-10",
  RING,
)

/**
 * Detayın kabuğu (tyro'nun kişi kartı): başlıkta büyük kimlik işareti, ad, alt satır ve özet
 * rakamları, rozetler; sağda Kopyala ve Kapat. Başlık sabit, altındaki bloklar kendi içinde kayar:
 * uzun bir listeyi kaydıran kişi kimin profiline baktığını kaybetmez. Kopyala tek kaydın düz
 * metnini panoya yazar (bilete yapıştırılabilsin).
 */
export function Shell({ icon, title, subtitle, badges, stats, copyText, toolbar, footer, children }) {
  const { t } = useLocale()
  const { onClose, avatar } = useContext(DetailFrameContext)
  const [copied, setCopied] = useState(false)
  const copy = useCallback(() => {
    navigator.clipboard?.writeText(copyText ?? "")
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }, [copyText])

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-start gap-4 border-b border-border/60 px-4 py-4 @[30rem]/detail:px-5">
        <Initials
          size="lg"
          text={avatar?.text}
          tone={avatar?.tone}
          icon={avatar ? avatar.icon : icon}
        />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold leading-tight tracking-tight">{title}</h2>
          {/* Dizi verilirse her öğe kendi satırında (kişinin giriş adresleri). */}
          {[subtitle].flat().filter(Boolean).map((line) => (
            <p key={line} className="mt-0.5 truncate text-xs text-muted-foreground" title={line}>
              {line}
            </p>
          ))}
          {stats?.length > 0 && (
            <p className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              {stats.map((s, i) => (
                <Fragment key={s.unitKey + i}>
                  {i > 0 && (
                    <span aria-hidden="true" className="text-[0.75rem] text-muted-foreground/40">
                      ·
                    </span>
                  )}
                  <StatInline stat={s} />
                </Fragment>
              ))}
            </p>
          )}
          {badges?.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {badges.map((b) => (
                <Badge key={b.text} tone={b.tone}>
                  {b.text}
                </Badge>
              ))}
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {copyText && (
            <button
              type="button"
              onClick={copy}
              aria-label={t("security.copyOne")}
              title={t("security.copyOne")}
              className={HEAD_BUTTON}
            >
              <HugeiconsIcon icon={copied ? CheckmarkCircle02Icon : Copy01Icon} size={15} strokeWidth={1.8} />
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={t("security.detail.close")}
              title={t("security.detail.close")}
              className={HEAD_BUTTON}
            >
              <HugeiconsIcon icon={Cancel01Icon} className="size-4" strokeWidth={2} />
            </button>
          )}
        </div>
      </div>
      {toolbar && <div className="shrink-0 px-4 pt-3 @[30rem]/detail:px-5">{toolbar}</div>}
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-4 @[30rem]/detail:p-5">
        {children}
      </div>
      {footer && <div className="shrink-0">{footer}</div>}
    </div>
  )
}

/** Özetin tek rakamı: `10/10 sayfa`. Payda hep yazılır; birim bir kademe geride. */
function StatInline({ stat }) {
  const { t, locale } = useLocale()
  return (
    <span className="whitespace-nowrap text-[0.75rem] tabular-nums text-foreground/80">
      <span className="font-semibold">{stat.value}</span>
      {stat.total != null && <span className="text-muted-foreground/60">/{stat.total}</span>}
      <span lang={locale} className="ms-1 text-[0.625rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        {t(stat.unitKey)}
      </span>
    </span>
  )
}

/** Detay bloğu: küçük büyük harfli başlık + sayaç, serbest gövde (çip, not, liste). */
export function Block({ title, count, hint, children }) {
  return (
    <InsetGroup plain title={title} count={count} hint={hint}>
      {children}
    </InsetGroup>
  )
}

/** Ayraçlı satır listesi (sayfa erişimi gibi): soluk yüzey, 44px+ satırlar. */
export function RowList({ children }) {
  return (
    <ul className="divide-y divide-border/60 overflow-hidden rounded-2xl bg-muted/40 dark:bg-white/[0.04]">
      {children}
    </ul>
  )
}

/** "Neden bu kadar kişi": kapıyı açan kurala göre kırılım; sıfır kova çizilmez. */
export function ViaBreakdown({ counts, t }) {
  const parts = ["role", "centers", "admin", "open"]
    .filter((k) => counts[k] > 0)
    .map((k) => t(`security.via.count.${k}`).replace("{n}", counts[k]))
  if (parts.length <= 1) return null
  return <p className="px-1 text-[0.75rem] leading-relaxed text-muted-foreground">{parts.join(" · ")}</p>
}

/** Glif efsanesi: şekil renk körü denetçi için ayrışır, anlamını burada yazar. */
export function Legend({ t, locale }) {
  const items = [
    { via: "role", key: "security.legend.role" },
    { via: "centers", key: "security.legend.centers" },
    { via: "admin", key: "security.via.admin" },
    { via: "open", key: "security.via.open" },
    { via: "none", key: "security.via.none" },
  ]
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span lang={locale} className="text-[0.625rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        {t("security.legend.title")}
      </span>
      {items.map((item) => (
        <span key={item.via} className="flex items-center gap-1.5 text-[0.75rem] text-muted-foreground">
          <AccessGlyph via={item.via} />
          {t(item.key)}
        </span>
      ))}
    </div>
  )
}

/** Kişi çipleri: tıklayınca kişiye gider; dokunmatikte ok kalıcı (hover yok). */
export function PeopleList({ people, onNavigate, t }) {
  if (people.length === 0) return <Muted text={t("security.detail.nobody")} />
  return (
    <div className="flex flex-wrap gap-1.5">
      {people.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => onNavigate("people", p.id)}
          title={p.upn}
          className={cn(
            "group inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[0.75rem] font-medium transition-colors",
            "[@media(pointer:coarse)]:h-9 [@media(pointer:coarse)]:px-3",
            RING,
            p.isAdmin
              ? "bg-brand/[0.1] text-brand-ink hover:bg-brand/[0.16]"
              : "bg-foreground/[0.06] text-foreground/85 hover:bg-foreground/[0.1]",
          )}
        >
          {p.isAdmin && <HugeiconsIcon icon={ShieldKeyIcon} className="size-3" strokeWidth={1.9} />}
          {p.name}
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            className="size-3 opacity-0 transition-opacity group-hover:opacity-60 [@media(pointer:coarse)]:opacity-35"
            strokeWidth={2}
          />
        </button>
      ))}
    </div>
  )
}

/** Erişimin kaynağı, RENKLE DEĞİL ŞEKİLLE: dolu = rol, yarım = merkez, halka = yönetici, kesik = herkese açık. */
export function AccessGlyph({ via }) {
  if (via === "none") return <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full border border-foreground/25" />
  if (via === "admin") return <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full border-2 border-brand-via" />
  if (via === "open")
    return <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full border border-dashed border-foreground/40" />
  if (via === "centers") {
    return (
      <span aria-hidden="true" className="size-2.5 shrink-0 overflow-hidden rounded-full border border-brand-via">
        <span className="block h-full w-1/2 bg-brand-via" />
      </span>
    )
  }
  return <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-brand-via" />
}

export function Chips({ children }) {
  return <div className="flex flex-wrap gap-1.5">{children}</div>
}

export function Chip({ children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-7 items-center rounded-full bg-foreground/[0.06] px-2.5 text-[0.75rem] font-medium transition-colors hover:bg-foreground/[0.1]",
        "[@media(pointer:coarse)]:h-9 [@media(pointer:coarse)]:px-3",
        RING,
      )}
    >
      {children}
    </button>
  )
}

/** Satır içi değer plakası (izin dizesi gibi opak değerler). */
export function ValueChip({ children }) {
  return (
    <span className="inline-block max-w-full rounded-md bg-foreground/[0.06] px-1.5 py-0.5 text-[0.75rem] tabular-nums tracking-[0.015em] text-foreground/85 [font-variant-ligatures:none] [overflow-wrap:anywhere]">
      {children}
    </span>
  )
}

export function Note({ text, tone = "info" }) {
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-2xl px-3.5 py-3 text-[0.8125rem] leading-relaxed",
        tone === "warn" ? "bg-warning/[0.08] text-foreground/85" : "bg-muted/40 text-muted-foreground dark:bg-white/[0.04]",
      )}
    >
      <HugeiconsIcon
        icon={Alert02Icon}
        className={cn("mt-0.5 size-3.5 shrink-0", tone === "warn" ? "text-warning" : "text-muted-foreground")}
        strokeWidth={1.8}
      />
      <span>{text}</span>
    </div>
  )
}

export function Muted({ text }) {
  return <p className="px-1 text-[0.8125rem] text-muted-foreground">{text}</p>
}
