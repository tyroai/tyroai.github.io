// Telefonun üst şeridi ailenin düzeninde: yazı logosu, uygulama menüsü, altında sayfanın adı (bütün sayfaları açar) ve sağda kişi.
import { Suspense, lazy, useState } from "react"
import { useNavigate } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import { canOpenRoute } from "@/access"
import { BrandText } from "@/components/brand/BrandText"
import { UserAvatar } from "@/components/common/UserAvatar"
import { DropdownMenu, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useSidebar } from "@/components/ui/sidebar"
import { useAccess } from "@/hooks/useAccess"
import { useMe } from "@/hooks/useMe"
import { useSignOut } from "@/hooks/useSignOut"
import { useUnreadChangelog } from "@/hooks/useUnreadChangelog"
import { TyroAppSwitcher } from "@/tyro-brand/TyroAppSwitcher.jsx"
import { SetRows } from "./SetSeat"
import { UserMenuContent } from "./user-menu/UserMenuContent"

const PaletteSheet = lazy(() => import("./user-menu/PaletteSheet").then((m) => ({ default: m.PaletteSheet })))
const LanguageSheet = lazy(() => import("./user-menu/LanguageSheet").then((m) => ({ default: m.LanguageSheet })))

export function PhoneTitle({ label }) {
  const { setOpenMobile } = useSidebar()
  return (
    <div className="ty ty-top-word">
      <div>
        <BrandText />
        <TyroAppSwitcher current="trade" />
      </div>
      <h1>
        <button type="button" aria-haspopup="dialog" onClick={() => setOpenMobile(true)}>
          {label}
          <HugeiconsIcon icon={ArrowDown01Icon} size={12} strokeWidth={2} className="ty-i" />
        </button>
      </h1>
    </div>
  )
}

export function PhoneAccount() {
  const me = useMe()
  const access = useAccess()
  const navigate = useNavigate()
  const signOut = useSignOut()
  const unread = useUnreadChangelog()
  const showWhatsNew = canOpenRoute(access, "whats-new")
  const [sheet, setSheet] = useState(null) // "palette" | "language": menünün içinde değil, alttan açılır
  const open = (name) => () => requestAnimationFrame(() => setSheet(name))
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label={me.fullName} className="fam-me size-[1.875rem] shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <UserAvatar photoUrl={me.photoUrl} label={me.fullName} />
          </button>
        </DropdownMenuTrigger>
        <UserMenuContent
          me={me}
          showSecurity={canOpenRoute(access, "security")}
          showDefinitions={canOpenRoute(access, "definitions")}
          showWhatsNew={showWhatsNew}
          unreadChangelog={showWhatsNew ? unread : 0}
          navigate={navigate}
          onSignOut={signOut}
          side="bottom"
          onPaletteSheet={open("palette")}
          onLanguageSheet={open("language")}
          sets={<SetRows />}
        />
      </DropdownMenu>
      <Suspense fallback={null}>
        {sheet === "palette" && <PaletteSheet open onOpenChange={() => setSheet(null)} />}
        {sheet === "language" && <LanguageSheet open onOpenChange={() => setSheet(null)} />}
      </Suspense>
    </>
  )
}
