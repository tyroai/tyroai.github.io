import { BrandOrb } from "@/components/brand/BrandOrb"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useLocale } from "@/hooks/useLocale"
import { CHAT_INTENT } from "@/lib/chatIntent"
import "./dockToggle.css"

// Maskotun ölçüsü: görünen gövde ~1,27 katı (20 → ~26 px), komşu simgelerin (20 px) bir tık üstü.
const ORB = 20

/**
 * Başlığın sohbet düğmesi: TYRO'nun küresi, komşu simge düğmeleriyle aynı kutuda (36 px). Panel
 * açıkken küre dinler ve kutu zemin alır, kapalıyken durağandır; küre etkisizdir, tıklamayı düğme alır.
 */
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
          // Telefonda panel kapanınca odak buraya döner (açan öğe artık yoksa).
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
              // Kapalıyken durağan (her sayfada duruyor; küçük kürede hareket görünmüyor, SVG
              // animasyonu her karede işlemci yakıyordu); panel açıkken dinler.
              still={!open}
            />
          </span>
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
