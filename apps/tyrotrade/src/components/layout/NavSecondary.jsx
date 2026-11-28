import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { useAnimatedIcon } from "@/hooks/useAnimatedIcon"

export function NavSecondary({ items, activeId, onSelect, ...props }) {
  const { t } = useLocale()
  return (
    <SidebarGroup {...props}>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <NavSecondaryRow
              key={item.id}
              item={item}
              active={activeId === item.id}
              onSelect={onSelect}
              t={t}
            />
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

/** One footer row — separate component so it can call `useAnimatedIcon`. */
function NavSecondaryRow({ item, active, onSelect, t }) {
  const { icon, hoverProps } = useAnimatedIcon(item)
  return (
    <SidebarMenuItem className="relative">
      {active && (
        <span
          aria-hidden="true"
          className="absolute -left-2 top-1/2 z-10 h-5 w-[0.1875rem] -translate-y-1/2 rounded-r-full bg-brand shadow-[1px_0_6px_-1px_color-mix(in_oklch,var(--brand-text),transparent_45%)]"
        />
      )}
      <SidebarMenuButton
        isActive={active}
        onClick={() => (item.onClick ? item.onClick() : onSelect?.(item))}
        disabled={!!item.comingSoon}
        tooltip={t(item.labelKey)}
        {...hoverProps}
        className={cn(
          active && "text-brand [&_svg]:text-brand font-semibold",
        )}
      >
        {icon}
        <span>{t(item.labelKey)}</span>
        {/* Okunmamış sayacı — bugün yalnız Yenilikler kullanıyor. Daraltılmış
            (icon) kipte rakam sığmıyor, orada ikonun köşesinde bir noktaya
            iniyor: gösterge kaybolmasın ama satırı da taşırmasın. */}
        {item.badge > 0 && (
          <>
            <span className="ml-auto min-w-4 rounded-full bg-brand px-1 text-center text-[0.65625rem] font-semibold leading-4 text-white group-data-[collapsible=icon]:hidden">
              {item.badge}
            </span>
            <span
              aria-hidden="true"
              className="absolute right-1.5 top-1.5 hidden size-2 rounded-full bg-brand ring-2 ring-sidebar group-data-[collapsible=icon]:block"
            />
          </>
        )}
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}
