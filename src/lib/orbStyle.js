export const ORB_STYLE = "mascot"

export const LEGACY_ORB_STYLE_KEY = "tyro-orb-style-v1"

const SETTINGS_KEY = "tyro-orb-mascot-v2"
const SETTINGS_EVENT = "tyro:orb-mascot"

export const DEFAULT_MASCOT_SETTINGS = Object.freeze({
  expression: "neutral",
  mesh: true,
  glow: 0.75,
  gloss: 0.05,
  meshIntensity: 1,
  meshSpread: 1.05,
  speed: 1,
  blink: true,
  follow: true,
})

const clamp01 = (value, fallback) =>
  Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback

const clampSpeed = (value) =>
  Number.isFinite(value) ? Math.max(0.4, Math.min(2, value)) : DEFAULT_MASCOT_SETTINGS.speed

const clampMesh = (value, fallback) =>
  Number.isFinite(value) ? Math.max(0.5, Math.min(2, value)) : fallback

function normalizeSettings(raw) {
  if (!raw || typeof raw !== "object") return DEFAULT_MASCOT_SETTINGS
  return {
    expression:
      typeof raw.expression === "string" && raw.expression
        ? raw.expression
        : DEFAULT_MASCOT_SETTINGS.expression,
    mesh: typeof raw.mesh === "boolean" ? raw.mesh : DEFAULT_MASCOT_SETTINGS.mesh,
    glow: clamp01(raw.glow, DEFAULT_MASCOT_SETTINGS.glow),
    gloss: clamp01(raw.gloss, DEFAULT_MASCOT_SETTINGS.gloss),
    meshIntensity: clampMesh(raw.meshIntensity, DEFAULT_MASCOT_SETTINGS.meshIntensity),
    meshSpread: clampMesh(raw.meshSpread, DEFAULT_MASCOT_SETTINGS.meshSpread),
    speed: clampSpeed(raw.speed),
    blink: typeof raw.blink === "boolean" ? raw.blink : DEFAULT_MASCOT_SETTINGS.blink,
    follow: typeof raw.follow === "boolean" ? raw.follow : DEFAULT_MASCOT_SETTINGS.follow,
  }
}

let cachedRaw = null
let cachedSettings = DEFAULT_MASCOT_SETTINGS

export function readMascotSettings() {
  if (typeof window === "undefined") return DEFAULT_MASCOT_SETTINGS
  let raw
  try {
    raw = window.localStorage.getItem(SETTINGS_KEY)
  } catch {
    return DEFAULT_MASCOT_SETTINGS
  }
  if (raw === cachedRaw) return cachedSettings
  cachedRaw = raw
  if (!raw) {
    cachedSettings = DEFAULT_MASCOT_SETTINGS
    return cachedSettings
  }
  try {
    cachedSettings = normalizeSettings(JSON.parse(raw))
  } catch {
    cachedSettings = DEFAULT_MASCOT_SETTINGS
  }
  return cachedSettings
}

export function writeMascotSettings(patch) {
  if (typeof window === "undefined") return
  let stored
  try {
    stored = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) || "{}")
  } catch {
  }
  if (!stored || typeof stored !== "object") stored = {}
  const next = { ...stored, ...patch }
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
  } catch {
  }
  window.dispatchEvent(new Event(SETTINGS_EVENT))
}

export function resetMascotSettings() {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(SETTINGS_KEY)
  } catch {
  }
  window.dispatchEvent(new Event(SETTINGS_EVENT))
}

export function subscribeMascotSettings(callback) {
  window.addEventListener(SETTINGS_EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(SETTINGS_EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}
