export function agentNameKey(name) {
  const key = String(name ?? "").trim().toLowerCase().replace(/\s+/g, "")
  return key.replace(/^(tyro|tyro)/, "") || key
}

export function sameAgentName(a, b) {
  return agentNameKey(a) === agentNameKey(b)
}
