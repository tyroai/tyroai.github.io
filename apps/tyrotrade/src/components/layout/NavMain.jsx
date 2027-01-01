import { useSyncExternalStore } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import PlusSignCircleIcon from "@hugeicons/core-free-icons/PlusSignCircleIcon"
import { getUnreadCount, subscribeUnread } from "@/lib/chatBus"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useLocale } from "@/hooks/useLocale"
import { useAnimatedIcon } from "@/hooks/useAnimatedIcon"

const GROUP_LABEL = "text-[0.625rem] font-medium uppercase tracking-[0.14em] text-muted-foreground"

function NavItemRow({ item, active, unreadAnswers, onSelect, t }) {
  const { icon, hoverProps } = useAnimatedIcon(item)

  return (
    <SidebarMenuItem className="relative">
      <SidebarMenuButton
        isActive={active}
        tooltip={t(item.tooltipKey ?? item.labelKey)}
        disabled={!!item.comingSoon}
        onClick={() => onSelect(item)}
        {...hoverProps}
      >
        {icon}
        {
}
        <span className="flex-1 group-data-[collapsible=icon]:hidden">
          {t(item.labelKey)}
        </span>
        {
}
        {item.id === "chat" && unreadAnswers > 0 && (
          <>
            <span className="ml-auto inline-flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-brand px-1 text-[0.625rem] font-bold tabular-nums text-white group-data-[collapsible=icon]:hidden">
              {unreadAnswers > 9 ? "9+" : unreadAnswers}
            </span>
            <span
              aria-hidden="true"
              className="absolute right-1.5 top-1.5 hidden size-2 rounded-full bg-brand ring-2 ring-sidebar group-data-[collapsible=icon]:block"
            />
          </>
        )}
        {item.isExternal && (
          <HugeiconsIcon
            icon={ArrowUpRight01Icon}
            className="ml-auto size-3 shrink-0 text-muted-foreground/60 group-data-[collapsible=icon]:hidden"
            aria-hidden="true"
          />
        )}
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

export function NavMain({ items, activeId, onSelect, onQuickAction, labelKey = "nav.workspace" }) {
  const { t } = useLocale()
  const unreadAnswers = useSyncExternalStore(subscribeUnread, getUnreadCount, () => 0)
  return (
    <>
      {onQuickAction && (
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                type="button"
                onClick={() => onQuickAction?.()}
                tooltip={t("nav.quickAction", "Yeni sohbet")}
                className="fam-new cursor-pointer"
              >
                <HugeiconsIcon icon={PlusSignCircleIcon} />
                <span>{t("nav.quickAction", "Yeni sohbet")}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
      )}
      <SidebarGroup>
        <SidebarGroupLabel className={GROUP_LABEL}>
          {t(labelKey)}
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            {items.map((item) => (
              <NavItemRow
                key={item.id}
                item={item}
                active={activeId === item.id}
                unreadAnswers={unreadAnswers}
                onSelect={onSelect}
                t={t}
              />
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </>
  )
}
