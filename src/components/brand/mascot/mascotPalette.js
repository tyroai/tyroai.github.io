import { palettes } from "@/components/brand/mascot/mascot.mjs"
import { getPalette } from "@/data/palettes"

const MASCOT_PALETTE_ID = {
  fiesta: "insta",
  "ocean-breeze": "ocean-breeze-v2",
  "arctic-mint": "arctic-mint",
  "rose-blush": "rose-blush",
  "peach-sorbet": "peach-sorbet",
  "sunset-gradient": "sunset",
  "pastel-lavender": "pastel-lavender",
  "green-garden": "green-garden",
  "fiery-red": "fiery-red",
  "chocolate-delight": "chocolate",
  midnight: "midnight",
}

const FROM_SWATCH = new Set(["cobalt-sky", "evergreen"])

const SOLID_COLORS = {
  black: ["#262626", "#737373", "#ededed"],
  periwinkle: ["#1f223a", "#6d74b5", "#d8dbed"],
  obsidian: ["#17151f", "#6d5aa8", "#d9ccff"],
}

const FALLBACK = "ocean-breeze-v2"

export function mascotColorsForPalette(paletteId) {
  const solid = SOLID_COLORS[paletteId]
  if (solid) return solid
  if (FROM_SWATCH.has(paletteId)) return getPalette(paletteId).swatch
  const mascotId = MASCOT_PALETTE_ID[paletteId] ?? FALLBACK
  const entry = palettes.find((p) => p[0] === mascotId) ?? palettes.find((p) => p[0] === FALLBACK)
  return entry[2]
}
