// Demo: "tyro" yazı logosu + "energy" (paket "y" harfini çizmediği için ad yazıyla).
import { cn } from "@/lib/utils"
import { PRODUCT_COLOR, TyroBrandWord } from "@/tyro-brand/TyroBrand.jsx"

export function EnergyBrandText({ className }) {
  return (
    <span className={cn("inline-flex h-7 shrink-0 items-center gap-1.5", className)} role="img" aria-label="tyro energy">
      <TyroBrandWord height={22} className="h-[78%] w-auto" />
      <span className="text-[1.15em] font-semibold leading-none tracking-tight" style={{ color: PRODUCT_COLOR }}>
        energy
      </span>
    </span>
  )
}
