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

// Gruplar `lib/navGroups`ta (çentiğin varsayılanı da onu okur). Listede olmayan yeni bir sayfa
// ilk gruba düşer (kaybolmasın); boş grup çizilmez (kapalı sayfa, kitle).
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
  // Answers that landed while the user was on another page / tab. Read
  // straight from the store rather than threaded down through
  // DashboardLayout → Sidebar, since only this one row cares.
  const unreadAnswers = useSyncExternalStore(subscribeUnread, getUnreadCount, () => 0)
  // Hazırlanmış ama henüz açılmamış gün özeti. Aynı rozet, çünkü kullanıcı
  // için anlam aynı: "sohbette seni bekleyen bir şey var." Kaynak ise AYRI
  // (bkz. getPendingBriefCount) — okunmamış cevap sayacına yazmak, birini
  // temizleyen okumanın ötekini de sessizce temizlemesi demekti.
  const pendingBriefs = useSyncExternalStore(
    subscribeWarm,
    // ⚠️ PENCERE KAPANDIYSA ROZET DE SÖNER. Tampon bellekte durmaya devam
    // ediyor ama dashboard düğmesi pencere dışında özeti ARTIK AÇMIYOR
    // (etiket varsayılana dönüyor), yani yanan bir rozetin tıklanacak bir
    // karşılığı kalmıyordu — 23:55'te ısınıp 00:05'te bakan kullanıcının
    // göreceği şey buydu. Bir göstergenin en kötü hâli, işaret ettiği şeye
    // ulaşılamaması.
    () => (resolveBriefWindow() ? getPendingBriefCount(DAILY_BRIEF.freshMs) : 0),
    () => 0,
  )
  // Gündem Akışının okunmamış gönderi sayısı — AYRI bir kaynak ve ayrı bir
  // satır. Sohbet sayacına eklemek, birini temizleyen okumanın ötekini de
  // sessizce temizlemesi demekti (gün özetinde ölçülmüş aynı hata).
  const feedUnread = useFeedUnread()
  // Onaylarım: üstümde bekleyen iş sayısı (kapı kancada; sayfa işledikçe düşer).
  const pendingApprovals = useApprovalsCount()
  // Odak modunda Keşfet'in ve Onaylarım'ın sayısı susar; sohbetin cevabı kişinin kendi isteği, sürer.
  const quiet = useFocusMode().until != null
  // Sohbette seni bekleyen bir şey (okunmamış cevap, hazır gün özeti) varsa üstteki düğme
  // "Sohbete devam et" olur, sayısını taşır ve sohbeti sıfırlamadan açar; yoksa "Yeni sohbet".
  const waiting = unreadAnswers + pendingBriefs
  // Bekleyen yalnız hazır özetse düğme onu AÇAR: özet henüz dökümde değil, yalnız götürmek boş
  // sohbet gösterip özeti çöpe atıyordu. Okunmamış cevap varsa döküm zaten onu taşıyor.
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

/**
 * Tek satır — AYRI bir bileşen, çünkü `useAnimatedIcon` bir hook ve hook
 * `items.map` içinde çağrılamaz. `NavSecondary` aynı sebeple aynı şekli
 * taşıyor; ikisi tek desen.
 *
 * Animasyonu SATIR tetikliyor, ikonun kendi kutusu değil: 20px'lik glif
 * ~180px'lik satırın solunda duruyor ve etikete gelen imleç ona hiç
 * değmiyor — satır aydınlanırken ikon kıpırdamazdı (bkz. useAnimatedIcon).
 */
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
        // External items override the tooltip to mention "opens in a new
        // tab" — the collapsed-rail tooltip is the only affordance
        // icon-only users see.
        tooltip={t(item.tooltipKey ?? item.labelKey)}
        disabled={!!item.comingSoon}
        onClick={() => onSelect(item)}
        {...hoverProps}
        // Üzerine gelince ya da klavyeyle odaklanınca sayfanın parçası inmeye başlar.
        onPointerEnter={() => prefetchRoute(item.id)}
        onFocus={() => prefetchRoute(item.id)}
        className={cn(active && "text-brand [&_svg]:text-brand font-semibold")}
      >
        {icon}
        {/* Label has explicit collapsed-hide because shadcn's sidebar relies
            on `[&>span:last-child]:hidden` to clear the label on the
            icon-only rail. By adding a trailing external-link icon span
            AFTER the label (for item.isExternal), the label is no longer the
            last child and that rule misses it — so we hide it explicitly
            here. */}
        <span className="flex-1 group-data-[collapsible=icon]:hidden">{t(item.labelKey)}</span>
        {/* Unread answers. Count on the expanded rail; on the icon-only rail
            the label is gone, so it collapses to a dot pinned to the icon's
            corner. */}
        {/* ⚠️ Rozet kaynağı SATIRIN KENDİSİNDEN geliyor (`item.badge`), eskiden
            `item.id === "chat"` diye SABİT kodluydu. İkinci bir rozet için
            ikinci bir sabit dal açmak, üçüncüsünde aynı soruyu yeniden
            sordururdu. */}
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
