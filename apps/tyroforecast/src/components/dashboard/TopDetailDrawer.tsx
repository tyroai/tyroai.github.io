// ════════════════════════════════════════════════════════════════════════════
// TopDetailDrawer — Anasayfa Top kartları için sağdan açılan tam liste paneli
// ────────────────────────────────────────────────────────────────────────────
// Backdrop + slide-over panel + arama + ranked tam liste (rank badge, id+ad,
// %, ton, progress bar). Satış Tahmini sayfasındaki drawer ile aynı dil.
// ════════════════════════════════════════════════════════════════════════════

import { useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useDialogA11y } from '../../lib/useDialogA11y'
import { HugeiconsIcon } from '@hugeicons/react'
import { Search, X } from 'lucide-react'
import { fmtTon } from '../../lib/forecast/format.js'

type Item = { id: string; name: string | null; qty: number; pct: number }

export type TopDetailData = {
  title: string
  subtitle: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  icon: any
  accent: string
  entityLabel: string
  items: Item[]
}

const RANK_COLORS = ['#fbbf24', '#94a3b8', '#cd7f32']

export function TopDetailDrawer({ data, onClose }: { data: TopDetailData; onClose: () => void }) {
  const { title, subtitle, icon, accent, entityLabel, items } = data
  const [query, setQuery] = useState('')

  // Esc · odak tuzağı · odak dönüşü · kaydırma kilidi (lib/useDialogA11y)
  const panelRef = useRef<HTMLDivElement>(null)
  useDialogA11y(panelRef, onClose)

  const total = items.reduce((s, x) => s + Number(x.qty || 0), 0) || 1

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR')
    if (!q) return items
    return items.filter((it) => {
      const id = String(it.id ?? '').toLocaleLowerCase('tr-TR')
      const nm = String(it.name ?? '').toLocaleLowerCase('tr-TR')
      return id.includes(q) || nm.includes(q)
    })
  }, [items, query])

  return createPortal(
    <div className="fixed inset-0 z-[9998]">
      {/* Backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-slate-900/40 animate-[fadeIn_200ms_var(--ease-out)]"
        onClick={onClose}
      />
      {/* Panel — sağdan (Emil çekmece eğrisi) */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="absolute right-0 top-0 flex h-full w-full max-w-[440px] flex-col bg-card pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-modal animate-[slideInRight_280ms_var(--ease-drawer)]"
      >
        {/* Üst gradient şerit */}

        {/* Header */}
        <header className="flex shrink-0 items-start gap-3 border-b border-border px-5 py-4">
          <span
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-[1.5px] bg-card"
            style={{ borderColor: `${accent}38`, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.5)' }}
          >
            <HugeiconsIcon icon={icon} size={20} strokeWidth={1.9} color={accent} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-[15px] font-bold leading-tight text-foreground">{title}</h3>
            <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">{subtitle}</p>
            <div className="mt-1.5 flex items-center gap-2">
              <span
                className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums"
                style={{ background: `${accent}14`, color: accent }}
              >
                {items.length} {entityLabel}
              </span>
              <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">
                Toplam {fmtTon(total)}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
          >
            <X className="h-[18px] w-[18px]" strokeWidth={2} />
          </button>
        </header>

        {/* Arama */}
        <div className="shrink-0 px-5 py-3">
          <label className="flex items-center gap-2 rounded-lg border border-border/60 bg-card px-3 py-2 transition-colors focus-within:border-primary/35">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.8} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`${entityLabel} ara (kod veya ad)…`}
              className="min-w-0 flex-1 border-0 bg-transparent text-[12.5px] text-foreground outline-none placeholder:text-muted-foreground focus:outline-none focus:ring-0"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="grid h-5 w-5 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
                aria-label="Temizle"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2.2} />
              </button>
            )}
          </label>
        </div>

        {/* Liste */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-[12px] italic text-muted-foreground">
              "{query}" için sonuç yok
            </div>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {filtered.map((it, i) => {
                const v = Number(it.qty || 0)
                const pctRaw = it.pct != null ? Number(it.pct) : (total > 0 ? (v / total) * 100 : 0)
                const id = String(it.id ?? it.name ?? '—')
                const displayName = it.name && it.name !== id ? String(it.name) : null
                const rank = items.indexOf(it) + 1
                const rankColor = RANK_COLORS[rank - 1] || '#cbd5e1'
                return (
                  <li
                    key={`${id}-${i}`}
                    className="flex items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-muted/40"
                  >
                    <div
                      className="inline-flex h-[22px] min-w-[22px] shrink-0 items-center justify-center rounded-md px-1 text-[11px] font-semibold tabular-nums text-white"
                      style={{
                        background: rank <= 3 ? `linear-gradient(135deg, ${rankColor}, ${rankColor}cc)` : '#cbd5e1',
                        boxShadow: rank <= 3 ? `0 1px 3px ${rankColor}55` : 'none',
                      }}
                    >
                      {rank}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-baseline justify-between gap-2">
                        <span className="min-w-0 truncate text-[12px] font-bold leading-tight text-foreground" title={displayName ? `${id} • ${displayName}` : id}>
                          <span>{id}</span>
                          {displayName && <span className="ml-1 font-normal text-muted-foreground">• {displayName}</span>}
                        </span>
                        <span className="shrink-0 text-[11.5px] font-semibold tabular-nums" style={{ color: accent }}>
                          {pctRaw.toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="relative h-[5px] flex-1 overflow-hidden rounded-full bg-muted/60">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${Math.min(100, pctRaw)}%`, background: `linear-gradient(90deg, ${accent}aa, ${accent})` }}
                          />
                        </div>
                        <span className="shrink-0 text-[11px] font-semibold tabular-nums text-muted-foreground">
                          {fmtTon(v)}
                        </span>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
