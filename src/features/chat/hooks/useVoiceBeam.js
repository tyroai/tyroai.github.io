import { useMemo } from "react"
import { resolveBrandBeamColors } from "@/features/chat/lib/voiceBeam"
import { usePalette } from "@/hooks/usePalette"
import { useTheme } from "@/hooks/useTheme"

const colorCache = new Map()

function brandColorsFor(key) {
  if (!colorCache.has(key)) colorCache.set(key, resolveBrandBeamColors())
  return colorCache.get(key)
}

export function useVoiceBeamColors() {
  const { palette } = usePalette()
  const { theme } = useTheme()

  return useMemo(() => {
    const base = { theme: theme === "dark" ? "dark" : "light" }
    const colors = brandColorsFor(`${palette}|${theme}`)
    return colors ? { ...base, colors } : base
  }, [palette, theme])
}
