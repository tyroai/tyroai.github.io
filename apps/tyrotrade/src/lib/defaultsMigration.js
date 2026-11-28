// One-time client-side migration. 2026-08-08: app defaults changed (locale
// tr→en, palette fiesta→ocean-breeze-v2). The providers persist their CURRENT
// value to localStorage on every boot, so any browser that visited before the
// change carries the old defaults around as if the user had chosen them — the
// new defaults would never surface there. Bumping VERSION clears the persisted
// locale/palette ONCE; from then on preferences persist normally. Theme is
// deliberately left alone (its default didn't change; a chosen dark mode
// should survive).
const VERSION_KEY = "tyrotrade-defaults-v"
const VERSION = "4"

// v4 (2026-08-22): default palette ocean-breeze → ocean-breeze-v2. Kural v3
// ile aynı — yalnızca palet anahtarı, yalnızca değeri ESKİ VARSAYILAN'a
// eşitse. v3'ün sildiği şeyi geri koyuyor: karar değişti, mekanizma değil.
//
// v3 (2026-08-21): default palette ocean-breeze-v2 → ocean-breeze.
//
// Narrower than v2 on purpose, in two ways:
//
//   1. Only the PALETTE key, never the locale. v2 cleared both because both
//      defaults had changed; clearing locale now would throw away a language
//      someone deliberately picked since, for no reason at all.
//   2. Only when the stored value is still the OLD DEFAULT. A browser holding
//      `ocean-breeze-v2` almost certainly never chose it — the provider
//      persists whatever is current on every boot, so the old default was
//      written into every browser that ever loaded the app. Anything else in
//      there is a real choice and is left alone.
//
// A migration cannot tell "never chose" from "chose the thing that happened to
// be the default", so the one person who deliberately picked Ocean Breeze v2
// does lose that pick, once. That is the whole cost, and it is a two-click fix
// in the palette switcher.
const PREVIOUS_DEFAULT_PALETTE = "ocean-breeze"
// (Sonradan: eski turkuaz Ocean Breeze kalktı, `ocean-breeze` artık eski v2'nin renkleri;
// kayıtlı eski kimlikler `palettes.js` `knownPaletteId` ile taşınır. Bu göç bir kez koşmuş olanlar
// için bayrakla atlanır.)

export function applyDefaultsMigration() {
  try {
    if (window.localStorage.getItem(VERSION_KEY) === VERSION) return
    if (window.localStorage.getItem("tyrotrade-palette") === PREVIOUS_DEFAULT_PALETTE) {
      window.localStorage.removeItem("tyrotrade-palette")
    }
    window.localStorage.setItem(VERSION_KEY, VERSION)
  } catch {
    // storage unavailable — providers fall back to the new defaults anyway
  }
}
