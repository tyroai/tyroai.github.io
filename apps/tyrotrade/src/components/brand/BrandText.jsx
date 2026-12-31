// Demo: "tyro" + "trade" yazı logosu (ortak marka paketi). Boyu paket belirler (her yerde aynı);
// çağıranın boy sınıfları (h-*, w-*) yok sayılır.
import { cn } from "@/lib/utils"
import { TyroBrandWord } from "@/tyro-brand/TyroBrand.jsx"

const noSize = (c = "") =>
  c
    .split(/\s+/)
    .filter((t) => t && !/^!?(h|w|size)-/.test(t))
    .join(" ")

export function BrandText({ className }) {
  return <TyroBrandWord product="trade" color="var(--brand-logo-3, #0077b6)" className={cn("shrink-0", noSize(className))} />
}
