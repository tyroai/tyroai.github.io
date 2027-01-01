
export const AGENT_BRAND = "tyro"

const DISPLAY_PREFIX = /^\s*[Tt][Yy][Rr][OoAa](?:\s+(?=\S)|(?=[A-Z0-9]))/

const KEY_PREFIX = /^ty(?:ro|ra(?!tibot$))(?=.)/

export function agentDisplayName(name) {
  return String(name ?? "").replace(DISPLAY_PREFIX, "")
}

export function catalogNameKey(name) {
  return String(name ?? "")
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(KEY_PREFIX, "")
}

export function sameCatalogName(a, b) {
  const ka = catalogNameKey(a)
  return ka !== "" && ka === catalogNameKey(b)
}
