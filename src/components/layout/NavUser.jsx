import { HugeiconsIcon } from "@hugeicons/react"
import UnfoldMoreIcon from "@hugeicons/core-free-icons/UnfoldMoreIcon"
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { UserAvatar } from "@/components/common/UserAvatar"
import { DropdownMenu, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { useIsAppAdmin, useOpenRequestCount } from "@/hooks/useAuthorizations"
import { useLocale } from "@/hooks/useLocale"
import { useMe } from "@/hooks/useMe"
import { useMyProfileDetails } from "@/hooks/useMyProfileDetails"
import { usePageAccess } from "@/hooks/usePageAccess"
import { useSignOut } from "@/hooks/useSignOut"
import { cn } from "@/lib/utils"
import { UserButtonText } from "./user-menu/UserButtonText"
import { LanguageSheet } from "./user-menu/LanguageSheet"
import { PaletteSheet } from "./user-menu/PaletteSheet"
import { UserMenuContent } from "./user-menu/UserMenuContent"
import { loadWhatsNewRow } from "./user-menu/whatsNewRow"

export function NavUser({ unreadChangelog = 0 }) {
  const { isMobile, setOpenMobile } = useSidebar()
  const { t } = useLocale()
  const me = useMe()
  const { details } = useMyProfileDetails()
  const isAuthzAdmin = useIsAppAdmin() === true
  const isAdmin = isAuthzAdmin
  const openRequests = useOpenRequestCount()
  const badgeTotal = unreadChangelog + openRequests
  const securityTo = isAuthzAdmin
    ? openRequests > 0
      ? "/security?tab=requests"
      : "/security"
    : null
  const selfServiceDv = usePageAccess().selfServiceDv === true
  const navigateTo = useNavigate()
  const navigate = (to) => {
    navigateTo(to)
    if (isMobile) setOpenMobile(false)
  }
  const handleSignOut = useSignOut()
  const prefetch = () => void loadWhatsNewRow().catch(() => {})
  const [menuOpen, setMenuOpen] = useState(false)
  const [paletteSheet, setPaletteSheet] = useState(false)
  const [languageSheet, setLanguageSheet] = useState(false)

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              onPointerEnter={prefetch}
              onFocus={prefetch}
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground group-data-[collapsible=icon]:!size-8 group-data-[collapsible=icon]:!p-0 group-data-[collapsible=icon]:justify-center"
            >
              <div className="relative -ms-1 size-8 shrink-0 group-data-[collapsible=icon]:ms-0 group-data-[collapsible=icon]:size-6">
                <UserAvatar photoUrl={me.photoUrl} label={me.fullName} />
                {badgeTotal > 0 && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute -right-1 -top-1 grid min-w-[1rem] place-items-center rounded-full px-0.5 text-[0.5625rem] font-bold leading-4 tabular-nums ring-2 ring-sidebar",
                      openRequests > 0
                        ? "bg-amber-500 text-white"
                        : "bg-badge text-badge-foreground",
                    )}
                  >
                    {badgeTotal > 9 ? "9+" : badgeTotal}
                  </span>
                )}
              </div>
              {unreadChangelog > 0 && (
                <span className="sr-only">{t("user.badge.news", { n: unreadChangelog })}</span>
              )}
              {openRequests > 0 && (
                <span className="sr-only">{t("user.badge.requests", { n: openRequests })}</span>
              )}
              <UserButtonText
                name={me.fullName}
                subtitle={details?.jobTitle || me.email}
                menuOpen={menuOpen}
              />
              <HugeiconsIcon
                icon={UnfoldMoreIcon}
                strokeWidth={1.8}
                className="ms-auto size-4 shrink-0 text-muted-foreground group-data-[collapsible=icon]:hidden"
              />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <UserMenuContent
            me={me}
            isAdmin={isAdmin}
            securityTo={securityTo}
            selfServiceDv={selfServiceDv}
            openRequests={openRequests}
            unreadChangelog={unreadChangelog}
            navigate={navigate}
            onSignOut={handleSignOut}
            side={isMobile ? "bottom" : "right"}
            onPaletteSheet={
              isMobile ? () => requestAnimationFrame(() => setPaletteSheet(true)) : undefined
            }
            onLanguageSheet={
              isMobile ? () => requestAnimationFrame(() => setLanguageSheet(true)) : undefined
            }
          />
        </DropdownMenu>
        {isMobile && <PaletteSheet open={paletteSheet} onOpenChange={setPaletteSheet} />}
        {isMobile && <LanguageSheet open={languageSheet} onOpenChange={setLanguageSheet} />}
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
