import { useMemo } from "react"
import { baseLook, lookPalette, paletteTokens } from "@/features/widgets/paletteTokens"
import { inkOfColors, useBrandInk } from "@/features/widgets/useBrandInk"
import { useTheme } from "@/hooks/useTheme"

export function useChipLook(look) {
  const global = useBrandInk()
  const { theme } = useTheme()
  const base = baseLook(look)
  const own = lookPalette(look)
  return useMemo(() => {
    if (!base || base === "standard" || base === "plain") return {}
    const tokens = own ? paletteTokens(own, theme === "dark" ? "dark" : "light") : null
    const ink =
      base === "palette"
        ? ((tokens && inkOfColors(tokens["--brand-from"], tokens["--brand-via"])) ?? global)
        : undefined
    return {
      "data-chip-look": base,
      "data-chip-ink": ink ?? undefined,
      "data-chip-own": own ? "" : undefined,
      style: tokens ?? undefined,
    }
  }, [base, own, theme, global])
}
