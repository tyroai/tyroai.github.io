import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  Search,
  LogOut,
  UserRound,
  Settings as SettingsIcon,
  CalendarRange,
  Tag,
  Coins,
  Target,
  X,
  ChevronRight,
} from 'lucide-react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Home01Icon,
  AiBrain04Icon,
  SidebarLeftIcon,
} from '@hugeicons/core-free-icons'
import { useMsal } from '../lib/forecast/msalContext.jsx'

// ─── Page meta (başlık + gradient subtitle + ikon + accent rengi) ───────────
// renderIcon: başlığın solundaki stroke-bordered ikon kutusu için
const PAGE_META: Record<string, {
  title: string
  subtitle: string
  accent: string
  renderIcon: () => ReactNode
}> = {
  home: {
    title: 'Ana Sayfa',
    subtitle: 'Yönetici Özeti · Tahmin Sonuçları',
    accent: '#1e467a',
    renderIcon: () => <HugeiconsIcon icon={Home01Icon} size={18} strokeWidth={1.9} color="#1e467a" />,
  },
  forecast: {
    title: 'Satış Tahmini',
    subtitle: 'AI destekli zaman serisi modelleri',
    accent: '#f07a23',
    renderIcon: () => <HugeiconsIcon icon={AiBrain04Icon} size={18} strokeWidth={1.9} color="#f07a23" />,
  },
  plan: {
    title: 'Tahmin Listesi',
    subtitle: 'Haftalık ürün tahmin planı',
    accent: '#1e467a',
    renderIcon: () => <CalendarRange size={18} strokeWidth={1.8} className="text-[#1e467a]" />,
  },
  pricing: {
    title: 'Fiyat Yönetimi',
    subtitle: 'Ürün bazlı maliyet tanımları',
    accent: '#d97706',
    renderIcon: () => <Tag size={18} strokeWidth={1.8} className="text-[#d97706]" />,
  },
  fx: {
    title: 'Tahmini Kurlar',
    subtitle: 'ERP\'de tanımlı yıl ve ay bazlı kur tahminleri',
    accent: '#0891b2',
    renderIcon: () => <Coins size={18} strokeWidth={1.8} className="text-cyan-600" />,
  },
  budget: {
    title: 'Bütçe Tahmini',
    subtitle: 'Ürün bazlı aylık satış bütçesi (ton)',
    accent: '#059669',
    renderIcon: () => <Target size={18} strokeWidth={1.8} className="text-emerald-600" />,
  },
  settings: {
    title: 'Ayarlar',
    subtitle: 'Sistem ve hesap tercihleri',
    accent: '#8b5cf6',
    renderIcon: () => <SettingsIcon size={18} strokeWidth={1.8} className="text-violet-600" />,
  },
}

// İkonlar Sidebar ile birebir eşitlendi — kullanıcı arama sonuçlarında aynı
// görsel dili görüyor (Home01Icon ve AiBrain04Icon HugeIcons; diğerleri
// lucide — Sidebar da bu kombinasyonu kullanıyor). Sıra menüdeki akışla aynı.
const NAV_OPTIONS: Array<{
  key: string
  label: string
  renderIcon: () => ReactNode
}> = [
  {
    key: 'home',
    label: 'Ana Sayfa',
    renderIcon: () => <HugeiconsIcon icon={Home01Icon} className="h-4 w-4 text-foreground/70" strokeWidth={1.8} />,
  },
  {
    key: 'forecast',
    label: 'Satış Tahmini',
    renderIcon: () => <HugeiconsIcon icon={AiBrain04Icon} className="h-4 w-4 text-foreground/70" strokeWidth={1.8} />,
  },
  {
    key: 'plan',
    label: 'Tahmin Listesi',
    renderIcon: () => <CalendarRange className="h-4 w-4 text-foreground/70" strokeWidth={1.8} />,
  },
  {
    key: 'pricing',
    label: 'Fiyat Yönetimi',
    renderIcon: () => <Tag className="h-4 w-4 text-foreground/70" strokeWidth={1.8} />,
  },
  {
    key: 'fx',
    label: 'Tahmini Kurlar',
    renderIcon: () => <Coins className="h-4 w-4 text-foreground/70" strokeWidth={1.8} />,
  },
  {
    key: 'budget',
    label: 'Bütçe Tahmini',
    renderIcon: () => <Target className="h-4 w-4 text-foreground/70" strokeWidth={1.8} />,
  },
  {
    key: 'settings',
    label: 'Ayarlar',
    renderIcon: () => <SettingsIcon className="h-4 w-4 text-foreground/70" strokeWidth={1.8} />,
  },
]

type TopNavProps = {
  activePage: string
  onNavigate: (key: string) => void
  /** Telefon/tablet menü çekmecesini açar (lg altında) */
  onOpenMenu?: () => void
  /** Masaüstü: kenar çubuğunu daralt/aç */
  onToggleSidebar?: () => void
  sidebarOpen?: boolean
}

/**
 * Üst çubuk — tyroAI Header düzeni: [kenar çubuğu düğmesi] | tyro › Sayfa ……
 * [arama ⌘K] [profil]. 56px, alt çizgi, panelin içinde yapışkan.
 */
export function TopNav({ activePage, onNavigate, onOpenMenu, onToggleSidebar, sidebarOpen = true }: TopNavProps) {
  const meta = PAGE_META[activePage]
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b border-black/[0.06] bg-background/95 px-3 pt-[env(safe-area-inset-top)] backdrop-blur-sm sm:gap-3 sm:px-4 lg:top-2 lg:rounded-t-xl lg:px-6">
      {/* Telefon/tablet: çekmece · masaüstü: daralt/aç — aynı ikon, aynı yer */}
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Menüyü aç"
        className="-ml-1 grid h-10 w-10 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-black/[0.05] hover:text-foreground lg:hidden"
      >
        <HugeiconsIcon icon={SidebarLeftIcon} size={20} strokeWidth={1.8} />
      </button>
      <button
        type="button"
        onClick={onToggleSidebar}
        aria-label={sidebarOpen ? 'Kenar çubuğunu daralt' : 'Kenar çubuğunu aç'}
        aria-expanded={sidebarOpen}
        title={sidebarOpen ? 'Kenar çubuğunu daralt' : 'Kenar çubuğunu aç'}
        className="-ml-1 hidden h-9 w-9 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-black/[0.05] hover:text-foreground lg:grid"
      >
        <HugeiconsIcon icon={SidebarLeftIcon} size={20} strokeWidth={1.8} />
      </button>

      <span aria-hidden="true" className="h-5 w-px shrink-0 rounded-full bg-black/10" />

      {/* Yol: tyro › Sayfa. h1 sayfa adı — sayfa değişince odak buraya (App). */}
      <nav aria-label="Konum" className="flex min-w-0 items-center gap-1.5 text-[14px]">
        <span className="hidden font-medium text-foreground lg:inline">tyro</span>
        <ChevronRight aria-hidden="true" className="hidden h-3.5 w-3.5 shrink-0 text-muted-foreground/60 lg:block" strokeWidth={2} />
        <h1 id="page-title" tabIndex={-1} className="truncate font-medium text-foreground outline-none">
          {meta?.title || 'Ana Sayfa'}
        </h1>
      </nav>

      <span aria-hidden="true" className="min-w-0 flex-1" />

      <div className="hidden md:block">
        <SearchBar onNavigate={onNavigate} />
      </div>

      <ProfileMenu />
    </header>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// SearchBar — Cmd+K command palette with page navigation
// ════════════════════════════════════════════════════════════════════════════
function SearchBar({ onNavigate }: { onNavigate: (k: string) => void }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  // Cmd+K (Ctrl+K) global shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
        setOpen(true)
      } else if (e.key === 'Escape') {
        setOpen(false)
        inputRef.current?.blur()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // Outside click → close
  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open])

  const matches = useMemo(() => {
    if (!query.trim()) return NAV_OPTIONS
    const q = query.toLocaleLowerCase('tr-TR')
    return NAV_OPTIONS.filter((o) => o.label.toLocaleLowerCase('tr-TR').includes(q))
  }, [query])

  function pick(key: string) {
    onNavigate(key)
    setQuery('')
    setOpen(false)
    setActive(0)
    inputRef.current?.blur()
  }
  const activeIdx = Math.min(active, Math.max(0, matches.length - 1))

  return (
    <div ref={wrapRef} className="relative flex w-56 lg:w-72">
      <label className="flex h-9 w-full items-center gap-2 rounded-xl border border-black/[0.09] bg-background/60 px-3 text-muted-foreground shadow-[0_1px_1px_rgba(15,23,42,0.03)] transition-colors hover:bg-black/[0.02]">
        <Search className="h-4 w-4 shrink-0" strokeWidth={1.8} />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
            setActive(0)
          }}
          onKeyDown={(e) => {
            // Combobox deseni: oklar seçeneği gezer, Enter seçer (WCAG 4.1.2)
            if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, matches.length - 1)) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)) }
            else if (e.key === 'Enter' && matches.length > 0) pick(matches[activeIdx].key)
          }}
          placeholder="Ara…"
          aria-label="Sayfa ara"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && matches.length > 0 ? `${listId}-${activeIdx}` : undefined}
          className="min-w-0 flex-1 border-0 bg-transparent text-[14px] text-foreground outline-none ring-0 placeholder:text-muted-foreground focus:outline-none focus:ring-0 focus-visible:outline-none"
        />
        {!query && (
          <kbd aria-hidden="true" className="hidden h-5 shrink-0 items-center rounded-[5px] border border-black/10 bg-black/[0.03] px-1.5 font-sans text-[11px] font-medium text-foreground/70 lg:inline-flex">
            ⌘K
          </kbd>
        )}
        {query && (
          <button
            type="button"
            onClick={() => { setQuery(''); inputRef.current?.focus() }}
            className="hit grid h-6 w-6 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
            aria-label="Aramayı temizle"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
        )}
      </label>

      {open && (
        <div
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 overflow-hidden rounded-xl bg-card p-1 shadow-[0_0_0_1px_rgba(15,23,42,0.08),0_12px_32px_-8px_rgba(15,23,42,0.18)]"
        >
          <div className="px-2.5 pb-1 pt-1.5 text-[12px] font-medium text-muted-foreground">Sayfalar</div>
          <ul id={listId} role="listbox" aria-label="Sayfalar" className="max-h-[300px] overflow-y-auto">
            {matches.length === 0 && (
              <li role="presentation" className="px-3 py-4 text-center text-[13px] text-muted-foreground">
                "{query}" için sonuç yok
              </li>
            )}
            {matches.map((m, i) => (
              <li
                key={m.key}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === activeIdx}
                // mousedown: input blur olmadan seç
                onMouseDown={(e) => { e.preventDefault(); pick(m.key) }}
                onMouseEnter={() => setActive(i)}
                className={`flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-left text-[13px] text-foreground ${i === activeIdx ? 'bg-black/[0.05]' : ''}`}
              >
                {m.renderIcon()}
                <span className="flex-1">{m.label}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// ProfileMenu — Avatar with dropdown (logout)
// ════════════════════════════════════════════════════════════════════════════
// Avatar: kimlik işareti (eylem değil) → 60-30-10'da %30 tyro laciverti.
// Parıltılı tek renk ailesi geçişi: sol üstte açık ışık, ortada lacivert,
// altta derin lacivert. Turuncu yalnız eylemlere ayrılı.
const AVATAR_FILL = 'radial-gradient(120% 120% at 30% 15%, #7fa3d6 0%, #2d5f9e 42%, #1e467a 72%, #142f54 100%)'

function ProfileMenu() {
  const { account, logout } = useMsal()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handleClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const displayName = String(account?.name || account?.username || 'Kullanıcı')
  const email = String(account?.username || '')
  const initial = (displayName.trim().charAt(0) || 'K').toUpperCase()

  async function handleLogout() {
    if (busy) return
    setBusy(true)
    try {
      await logout()
    } catch (e) {
      console.error('[Logout] failed', e)
    } finally {
      setBusy(false)
      setOpen(false)
    }
  }

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Profil menüsü"
        className="hit grid h-8 w-8 place-items-center rounded-full text-[13px] font-semibold text-white ring-2 ring-white shadow-[0_0_0_3px_rgba(30,70,122,0.16),0_4px_12px_-3px_rgba(30,70,122,0.5),inset_0_1px_0_rgba(255,255,255,0.35)] transition-[filter,transform] [text-shadow:0_1px_1px_rgba(0,0,0,0.18)] hover:brightness-105 active:scale-[0.97]"
        style={{
          backgroundImage:
            AVATAR_FILL,
        }}
      >
        {initial}
      </button>

      {open && (
        <div
          className="absolute right-0 top-[calc(100%+6px)] z-40 w-[240px] overflow-hidden rounded-xl bg-card shadow-[0_0_0_1px_rgba(15,23,42,0.08),0_12px_32px_-8px_rgba(15,23,42,0.18)]"
        >
          <div className="flex items-start gap-3 border-b border-border px-3.5 py-3">
            <span
              aria-hidden="true"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[14px] font-semibold text-white shadow-[0_4px_12px_-3px_rgba(30,70,122,0.45),inset_0_1px_0_rgba(255,255,255,0.35)] [text-shadow:0_1px_1px_rgba(0,0,0,0.18)]"
              style={{
                backgroundImage:
                  AVATAR_FILL,
              }}
            >
              {initial}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-semibold text-foreground">{displayName}</div>
              {email && email !== displayName && (
                <div className="truncate text-[11px] text-muted-foreground">{email}</div>
              )}
            </div>
          </div>

          <div className="p-1">
            <button
              type="button"
              disabled
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-subtle-foreground transition"
            >
              <UserRound className="h-4 w-4" strokeWidth={1.8} />
              <span className="flex-1">Profil ayarları</span>
              <span className="text-[11px] text-subtle-foreground">Yakında</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              disabled={busy}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.8} />
              <span>{busy ? 'Çıkış yapılıyor…' : 'Çıkış yap'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
