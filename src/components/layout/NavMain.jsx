import { useSyncExternalStore } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import { getUnreadCount, subscribeUnread } from "@/lib/chatBus"
import { getPendingBriefCount, subscribeWarm } from "@/lib/warmStart"
import { DAILY_BRIEF, continueAsk, resolveBriefWindow } from "@/lib/dailyBriefPolicy"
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
import { useFeedUnread } from "@/hooks/useFeedUnread"
import { useApprovalsCount } from "@/hooks/useApprovalsCount"
import { useAppBriefCta } from "@/hooks/useDailyBriefCta"
import { useFocusMode } from "@/lib/focusMode"
import { cn } from "@/lib/utils"
import { prefetchRoute } from "@/lib/routeChunks"
import { NAV_GROUPS } from "@/lib/navGroups"
import { NewChatButton } from "./NewChatButton"

const GROUP_LABEL = "text-[0.6875rem] font-medium uppercase tracking-[0.14em] text-muted-foreground"

const GROUPS = NAV_GROUPS

function groupItems(items) {
  const known = new Set(GROUPS.flatMap((g) => g.ids))
  return GROUPS.map((g, i) => ({
    key: g.key,
    items: [
      ...g.ids.map((id) => items.find((it) => it.id === id)).filter(Boolean),
      ...(i === 0 ? items.filter((it) => !known.has(it.id)) : []),
    ],
  })).filter((g) => g.items.length)
}

export function NavMain({ items, activeId, onSelect, onQuickAction }) {
  const { t } = useLocale()
  const unreadAnswers = useSyncExternalStore(subscribeUnread, getUnreadCount, () => 0)
  const pendingBriefs = useSyncExternalStore(
    subscribeWarm,
    () => (resolveBriefWindow() ? getPendingBriefCount(DAILY_BRIEF.freshMs) : 0),
    () => 0,
  )
  const feedUnread = useFeedUnread()
  const pendingApprovals = useApprovalsCount()
  const quiet = useFocusMode().until != null
  const waiting = unreadAnswers + pendingBriefs
  const briefAsk = useAppBriefCta().ask
  const continueChat = (arg) =>
    onQuickAction?.(continueAsk({ unread: unreadAnswers, briefs: pendingBriefs, briefAsk, arg }))
  const badgeCount = {
    feed: quiet ? 0 : feedUnread,
    approvals: quiet ? 0 : pendingApprovals,
  }
  return (
    <>
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <NewChatButton waiting={waiting} onClick={continueChat} />
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
      {groupItems(items).map((group, i) => (
        <SidebarGroup key={group.key} data-tour={i === 0 ? "nav" : undefined}>
          <SidebarGroupLabel className={GROUP_LABEL}>{t(group.key)}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {group.items.map((item) => (
                <NavMainRow
                  key={item.id}
                  item={item}
                  active={activeId === item.id}
                  onSelect={onSelect}
                  t={t}
                  count={badgeCount[item.badge ?? item.id] ?? 0}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </>
  )
}

function NavMainRow({ item, active, onSelect, t, count = 0 }) {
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
        tooltip={t(item.tooltipKey ?? item.labelKey)}
        disabled={!!item.comingSoon}
        onClick={() => onSelect(item)}
        {...hoverProps}
        onPointerEnter={() => prefetchRoute(item.id)}
        onFocus={() => prefetchRoute(item.id)}
        className={cn(active && "text-brand [&_svg]:text-brand font-semibold")}
      >
        {icon}
        {
}
        <span className="flex-1 group-data-[collapsible=icon]:hidden">{t(item.labelKey)}</span>
        {
}
        {
}
        {count > 0 && (
          <>
            <span className="ml-auto inline-flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-brand-solid px-1 text-[0.6875rem] font-bold tabular-nums text-white group-data-[collapsible=icon]:hidden">
              {count > 9 ? "9+" : count}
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
            className="ml-auto size-3.5 shrink-0 text-muted-foreground/60 group-data-[collapsible=icon]:hidden"
            aria-hidden="true"
          />
        )}
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}
