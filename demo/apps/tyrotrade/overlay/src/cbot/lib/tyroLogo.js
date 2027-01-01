import { TYR, WORDMARK } from "@/tyro-brand/tyroWordmark"

// DEMO: indirilen çıktıların soluk filigranı tyro yazı logosudur ("tyr" harfleri + küre dairesi).
const { cx, cy, r } = WORDMARK.orb

export const TYRO_BOX = { w: 504, h: 260 }

export const TYRO_PATHS = [
  { fill: "#0b0b12", d: TYR },
  { fill: "#0b0b12", d: `M${cx} ${cy - r}a${r} ${r} 0 1 0 0 ${2 * r}a${r} ${r} 0 1 0 0 ${-2 * r}Z` },
]
