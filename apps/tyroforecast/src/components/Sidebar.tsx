// ════════════════════════════════════════════════════════════════════════════
// Sidebar — tyroAI düzeni (shadcn "inset" kenar çubuğu)
// ────────────────────────────────────────────────────────────────────────────
// Açık gri kabuk zemininde düz menü; içerik sağda yuvarlak beyaz panel.
// Açık (240px) ↔ ikon şeridi (64px) üst çubuktaki düğmeyle değişir, tercih
// kalıcı. Hover ile açılma YOK (tyroAI gibi): imleç sol kenardan geçerken menü
// fırlamıyor. Etiketler cümle düzeninde; aktif satır = nötr dolgu (renkli
// LED şerit ve gradyan yok).
// ════════════════════════════════════════════════════════════════════════════

import { type ComponentType } from 'react'
import { Settings, CalendarRange, Tag, Coins, Target } from 'lucide-react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Home01Icon, AiBrain04Icon } from '@hugeicons/core-free-icons'
import { TyroMark, TyroWordmark } from './TyroLogo'
import { TyroAppSwitcher } from '../tyro-brand/TyroAppSwitcher.jsx'

type IconCmp = ComponentType<{ className?: string; strokeWidth?: number }>
type NavItem = { key: string; label: string; Icon: IconCmp }
type NavGroup = { title: string; items: NavItem[] }

const HomeIcon: IconCmp = ({ className, strokeWidth = 1.8 }) => <HugeiconsIcon icon={Home01Icon} className={className} strokeWidth={strokeWidth} />
const ForecastIcon: IconCmp = ({ className, strokeWidth = 1.8 }) => <HugeiconsIcon icon={AiBrain04Icon} className={className} strokeWidth={strokeWidth} />

// Menü iş akışı sırasında: Pano → Tahmin akışı → Planlama tanımları
const TOP_GROUPS: NavGroup[] = [
  { title: 'Pano', items: [{ key: 'home', label: 'Ana Sayfa', Icon: HomeIcon }] },
  {
    title: 'Tahmin akışı',
    items: [
      { key: 'forecast', label: 'Satış Tahmini', Icon: ForecastIcon },
      { key: 'plan', label: 'Tahmin Listesi', Icon: CalendarRange },
    ],
  },
  {
    title: 'Planlama tanımları',
    items: [
      { key: 'pricing', label: 'Fiyat Yönetimi', Icon: Tag },
      { key: 'fx', label: 'Tahmini Kurlar', Icon: Coins },
      { key: 'budget', label: 'Bütçe Tahmini', Icon: Target },
    ],
  },
]
const BOTTOM_ITEMS: NavItem[] = [{ key: 'settings', label: 'Ayarlar', Icon: Settings }]

type SidebarProps = {
  activePage: string
  onPageChange: (key: string) => void
  /** İkon şeridi (yalnız masaüstü) */
  collapsed?: boolean
  /** 'drawer': telefon/tablet çekmecesi — dokunmatik boyutlar */
  variant?: 'rail' | 'drawer'
}

export function Sidebar({ activePage, onPageChange, collapsed = false, variant = 'rail' }: SidebarProps) {
  const drawer = variant === 'drawer'
  const c = collapsed && !drawer
  return (
    <nav aria-label="Ana menü" className="flex h-full w-full flex-col">
      {/* Marka — üst çubukla aynı yükseklik (56px) */}
      {/* Demo: yazı logosu küreyi taşır (ayrı küre yalnız daraltılmışken); sağında tyro uygulama menüsü. */}
      <div className={`flex h-14 shrink-0 items-center gap-1 ${c ? 'justify-center' : ''}`}>
        <button
          type="button"
          onClick={() => onPageChange('home')}
          aria-label="Ana Sayfa"
          className={`flex items-center rounded-lg ${c ? 'justify-center px-0' : 'px-2'}`}
        >
          {c && <TyroMark size={26} />}
          <span className={`flex overflow-hidden transition-[opacity,max-width] duration-200 ease-linear ${c ? 'max-w-0 opacity-0' : 'max-w-[12rem] opacity-100'}`}>
            <TyroWordmark height={19} />
          </span>
        </button>
        {!c && <TyroAppSwitcher current="forecast" />}
      </div>

      <div className="mt-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overflow-x-hidden">
        {TOP_GROUPS.map((g) => (
          <div key={g.title} className="flex flex-col gap-0.5">
            <div
              aria-hidden={c}
              className={`flex h-7 items-center px-2 text-[12px] font-medium text-muted-foreground transition-opacity duration-150 ${c ? 'pointer-events-none -mt-3 h-3 opacity-0' : ''}`}
            >
              {!c && g.title}
            </div>
            {g.items.map((item) => (
              <Item key={item.key} item={item} active={item.key === activePage} onSelect={() => onPageChange(item.key)} collapsed={c} drawer={drawer} />
            ))}
          </div>
        ))}
      </div>

      <div className="flex shrink-0 flex-col gap-0.5 pt-2">
        {BOTTOM_ITEMS.map((item) => (
          <Item key={item.key} item={item} active={item.key === activePage} onSelect={() => onPageChange(item.key)} collapsed={c} drawer={drawer} />
        ))}
        {!c && (
          <p className="truncate px-2 pb-1 pt-2 text-[11px] text-subtle-foreground">
            © {new Date().getFullYear()} TYRO Tech
          </p>
        )}
      </div>
    </nav>
  )
}

function Item({ item, active, onSelect, collapsed, drawer }: {
  item: NavItem; active: boolean; onSelect: () => void; collapsed: boolean; drawer: boolean
}) {
  const { label, Icon } = item
  return (
    <button
      type="button"
      onClick={onSelect}
      title={collapsed ? label : undefined}
      aria-label={collapsed ? label : undefined}
      aria-current={active ? 'page' : undefined}
      className={`flex w-full items-center gap-2.5 overflow-hidden rounded-lg text-left text-[14px] transition-colors ${
        drawer ? 'h-11 px-2.5' : 'h-9 px-2.5'
      } ${collapsed ? 'justify-center !px-0' : ''} ${
        active
          ? 'bg-black/[0.06] font-medium text-foreground'
          : 'text-foreground/75 hover:bg-black/[0.04] hover:text-foreground'
      }`}
    >
      <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-primary' : 'text-foreground/60'}`} strokeWidth={1.8} />
      {!collapsed && <span className="truncate">{label}</span>}
    </button>
  )
}
