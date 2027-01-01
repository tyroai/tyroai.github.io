import { useNavigate } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDataTransferHorizontalIcon from "@hugeicons/core-free-icons/ArrowDataTransferHorizontalIcon"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { returnPath } from "@/lib/sections"
import { cn } from "@/lib/utils"

// Ayrı uygulama gibi duran bölümlerin (`lib/sections`) kenar menüsü parçaları.

/** "tyro'ya geç": TYRO'daki "Yeni sohbet" hapıyla aynı yer ve dil; gelinen sayfaya döner. */
export function SectionSwitch({ label }) {
  const navigate = useNavigate()
  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              type="button"
              tooltip={label}
              onClick={() => navigate(returnPath())}
              className="cursor-pointer bg-gradient-to-r from-brand-from via-brand-via to-brand-to text-brand-on-ramp shadow-sm duration-200 ease-linear hover:brightness-110 hover:text-brand-on-ramp active:text-brand-on-ramp"
            >
              <HugeiconsIcon icon={ArrowDataTransferHorizontalIcon} />
              <span className="flex-1 group-data-[collapsible=icon]:hidden">{label}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

export function SectionGroup({ label, className, children }) {
  return (
    <SidebarGroup className={className}>
      {label && (
        <SidebarGroupLabel className="text-[0.6875rem] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          {label}
        </SidebarGroupLabel>
      )}
      <SidebarGroupContent>
        <SidebarMenu>{children}</SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

/** `active`: açık sayfa. `pressed`: sayfa değil, seçili bir görünüm (yan çizgisiz). */
export function SectionRow({ icon, label, active, pressed, onClick }) {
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
        tooltip={label}
        onClick={onClick}
        aria-current={active ? "page" : undefined}
        aria-pressed={pressed}
        className={cn((active || pressed) && "text-brand [&_svg]:text-brand font-semibold")}
      >
        <HugeiconsIcon icon={icon} />
        <span className="flex-1 truncate group-data-[collapsible=icon]:hidden">{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}
