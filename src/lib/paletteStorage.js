import { DEFAULT_PALETTE, knownPaletteId } from "@/data/palettes"

export const PALETTE_KEY = "tyro-palette"

const RESET_KEY = "tyro-palette-default-reset"
const OLD_FLAGS = ["tyro-palette-default-ocean"]
const AUTO_SAVED = new Set(["fiesta", "ocean-breeze"])

export function readAiPalette(storage) {
  try {
    if (!storage.getItem(RESET_KEY)) {
      storage.setItem(RESET_KEY, "1")
      for (const key of OLD_FLAGS) storage.removeItem(key)
      if (AUTO_SAVED.has(storage.getItem(PALETTE_KEY))) storage.removeItem(PALETTE_KEY)
    }
    return knownPaletteId(storage.getItem(PALETTE_KEY)) ?? DEFAULT_PALETTE
  } catch {
    return DEFAULT_PALETTE
  }
}

export function saveChoice(storage, key, value) {
  try {
    storage.setItem(key, value)
  } catch {
  }
}
