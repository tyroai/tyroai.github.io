import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { Badge, Initials } from "./primitives"
import { COLUMN_KEYS, unitKeyFor, VIEW_ICON } from "./rows"

const CHIP = "inline-flex h-6 items-center rounded-full px-2 text-xs"

/**
 * Ölçer: rakam kesin cevabı, çubuk SIRALAMAYI verir. Mürekkep NÖTR — geniş erişim bir bulgu değil
 * bir olgu; paydası bilinmeyen kolona (merkezler) çizilmez.
 */
function Meter({ value, total }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0
  return (
    <span aria-hidden="true" className="block h-[0.1875rem] w-full overflow-hidden rounded-full bg-foreground/[0.08]">
      <span className="block h-full rounded-full bg-foreground/35" style={{ width: `${pct}%` }} />
    </span>
  )
}

/** Kişi satırında adres yerel kısım + soluk alan adı (tyro'nun `IdentityCell`i). */
function Subtitle({ text, split }) {
  const at = split ? text.indexOf("@") : -1
  if (at === -1) return <>{text}</>
  return (
    <>
      <span className="text-foreground/80">{text.slice(0, at)}</span>
      <span className="text-foreground/55">{text.slice(at)}</span>
    </>
  )
}

/** İkinci sütun: ilk birkaç çip + "+n"; hiç yoksa satırın notu (simge + soluk cümle). */
function Chips({ row, shown }) {
  const { note } = row
  if (!row.chips.length) {
    if (note.warn)
      return (
        <span className={cn(CHIP, "self-start bg-warning/12 font-medium text-warning")}>
          <HugeiconsIcon icon={Alert02Icon} className="me-1 size-3 shrink-0" strokeWidth={2} />
          {note.text}
        </span>
      )
    return (
      <span className="flex min-w-0 items-center gap-1.5 text-xs text-foreground/65">
        {note.icon && (
          <HugeiconsIcon icon={note.icon} className="size-3.5 shrink-0 text-brand-ink" strokeWidth={2} />
        )}
        <span className="truncate">{note.text}</span>
      </span>
    )
  }
  const rest = row.chips.length - shown
  return (
    <span className="flex min-w-0 flex-wrap gap-1">
      {row.chips.slice(0, shown).map((c) => (
        <span key={c.id} className={cn(CHIP, "max-w-[10rem] bg-foreground/[0.06] text-foreground/80")}>
          <span className="truncate">{c.label}</span>
        </span>
      ))}
      {rest > 0 && (
        <span className={cn(CHIP, "bg-foreground/[0.04] font-medium text-foreground/70")}>+{rest}</span>
      )}
    </span>
  )
}

function Row({ row, view, open, wide, onOpen }) {
  return (
    <li className={cn("transition-colors", open ? "bg-foreground/[0.06]" : "hover:bg-foreground/[0.03]")}>
      <button
        type="button"
        data-row-id={row.id}
        onClick={() => onOpen(row.id)}
        aria-current={open ? "true" : undefined}
        className="flex min-h-12 w-full min-w-0 items-center gap-3 py-2 ps-4 pe-4 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40 [@media(pointer:coarse)]:min-h-14"
      >
        <Initials text={row.initials} tone={row.tone} icon={VIEW_ICON[view]} />
        <span className={cn("flex min-w-0 flex-1 gap-x-4 gap-y-1", wide ? "items-center" : "flex-col")}>
          <span className={cn("block min-w-0", wide && "w-[18rem] shrink-0")}>
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-[0.8125rem] font-medium tracking-[-0.006em]">{row.title}</span>
              {row.badges?.map((b) => (
                <Badge key={b.text} tone={b.tone}>
                  {b.text}
                </Badge>
              ))}
            </span>
            {row.subtitle && (
              <span className="mt-0.5 block truncate text-[0.75rem] text-muted-foreground">
                <Subtitle text={row.subtitle} split={view === "people"} />
                {row.subtitleMore > 0 && <span className="text-foreground/55"> +{row.subtitleMore}</span>}
              </span>
            )}
          </span>
          <Chips row={row} shown={wide ? 3 : 2} />
        </span>
        <span className="flex w-[2.875rem] shrink-0 flex-col items-end gap-1">
          <span
            className={cn(
              "text-[0.8125rem] font-medium leading-none tabular-nums",
              row.warn ? "text-warning" : "text-foreground/80",
            )}
          >
            {row.count}
            {row.total != null && <span className="text-muted-foreground/60">/{row.total}</span>}
          </span>
          {row.total != null && <Meter value={row.count} total={row.total} />}
        </span>
      </button>
    </li>
  )
}

/**
 * Usta listesi (tyro'nun Kullanıcılar listesi): kart yüzeyinde başlık satırı (sütun adları ·
 * sayaç · satır sonundaki rakamın BİRİMİ) ve ayraçlı satırlar. Açık satır yalnız zeminle ayrılır.
 * `wide` iken ad ve çipler iki sütun; dar listede alt alta.
 */
export function MasterList({ view, rows, visible, openId, wide, onOpen, listRef, onKeyDown }) {
  const { t, locale } = useLocale()
  const [mainKey, chipsKey] = COLUMN_KEYS[view]
  return (
    <div
      ref={listRef}
      onKeyDown={onKeyDown}
      className="min-w-0 rounded-2xl bg-card shadow-[0_0_0_1px_var(--border)]"
    >
      <div className="flex min-h-11 items-center gap-3 border-b border-border/60 ps-4 pe-4">
        <span
          lang={locale}
          aria-hidden="true"
          className="flex min-w-0 flex-1 gap-4 ps-11 text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-muted-foreground"
        >
          <span className={cn("truncate", wide && "w-[18rem] shrink-0")}>{t(mainKey)}</span>
          {wide && <span className="truncate">{t(chipsKey)}</span>}
        </span>
        <span className="shrink-0 text-[0.8125rem] tabular-nums text-muted-foreground">
          {t("security.list.showing").replace("{n}", visible.length).replace("{total}", rows.length)}
        </span>
        <span
          lang={locale}
          className="w-[2.875rem] shrink-0 text-end text-[0.625rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
        >
          {t(unitKeyFor(view))}
        </span>
      </div>

      {visible.length === 0 ? (
        <p className="px-4 py-12 text-center text-sm text-muted-foreground">{t("security.noMatch")}</p>
      ) : (
        <ul aria-label={t(`security.view.${view}`)} className="divide-y divide-border/60">
          {visible.map((row) => (
            <Row key={row.id} row={row} view={view} open={row.id === openId} wide={wide} onOpen={onOpen} />
          ))}
        </ul>
      )}
    </div>
  )
}
