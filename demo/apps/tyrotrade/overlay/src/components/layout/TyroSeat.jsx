// TYRO'nun yeri: üst şeridin sağı, telefonda alt çubuğun ortası (ailenin öteki uygulamalarıyla aynı nokta).
// Anasayfa açıkken küreyi o doldurur ve gördüklerini aydınlatır; öteki sayfalarda aynı küre sohbeti açar.
import { Orb } from "@tyro/ui/Orb.jsx"
import { seatRef, useTaken } from "@tyro/trade-home/seat.js"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

export function TyroSeat({ label, size = 30, pressed, onClick }) {
  const taken = useTaken()
  return (
    <span ref={seatRef} className="ty fam-seat">
      {!taken && (
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" className="ty-tyro" aria-label={label} aria-pressed={pressed} onClick={onClick}>
              <Orb size={size} />
            </button>
          </TooltipTrigger>
          <TooltipContent>{label}</TooltipContent>
        </Tooltip>
      )}
    </span>
  )
}
