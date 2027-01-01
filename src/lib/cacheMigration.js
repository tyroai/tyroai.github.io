import { LEGACY_CONFIG_KEYS } from "@/lib/configCache"
import { LEGACY_ORB_STYLE_KEY } from "@/lib/orbStyle"

const LEGACY_SCENE_KEYS = [
  ...["morning", "evening", "travel"].map((id) => `tyro-home-scene-${id}-v1`),
  "tyro-home-scene-morning-v2",
  "tyro-kadran-scene-morning-v2",
  "tyro-kadran-scene-day-v2",
  "tyro-kadran-scene-day-v3",
]
const LEGACY_SHELF_KEY = "tyro-home-picks-v1"

export function applyCacheMigration() {
  try {
    for (const key of [
      ...LEGACY_CONFIG_KEYS,
      LEGACY_ORB_STYLE_KEY,
      ...LEGACY_SCENE_KEYS,
      LEGACY_SHELF_KEY,
    ])
      window.localStorage.removeItem(key)
  } catch {
  }
}
