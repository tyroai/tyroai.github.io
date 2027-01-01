import { BrandOrb } from "@/components/brand/BrandOrb"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useLocale } from "@/hooks/useLocale"
import { CHAT_INTENT } from "@/lib/chatIntent"
import "./dockToggle.css"

const ORB = 20

export function DockToggle({ open, onToggle }) {
  const { t } = useLocale()
  const label = t("chatDock.toggle")
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          aria-pressed={open}
          data-dock-toggle=""
          data-tour="chat-dock"
          {...CHAT_INTENT}
          onClick={onToggle}
          className="dock-toggle"
        >
          <span aria-hidden="true" inert className="dock-toggle-orb">
            <BrandOrb
              surface="dashboard"
              state={open ? "listening" : "idle"}
              mascotState={open ? "listening" : "idle"}
              size={ORB}
              still={!open}
            />
          </span>
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
