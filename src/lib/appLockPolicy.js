
export function appliesTo(kind) {
  return kind === "agent" || kind === "aiApp"
}
export const APP_LOCK = {
  enabled: true,

  adminBypass: true,
}
