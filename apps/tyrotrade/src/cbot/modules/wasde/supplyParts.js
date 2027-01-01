const num = (v) => typeof v === "number" && Number.isFinite(v)

export function supplyParts(entries, period, i, { world = false } = {}) {
  const entry = (id) => entries.find((e) => e.id === id)
  const read = (id) => entry(id)?.get(period, i) ?? null
  const direct = read("domestic")
  const useTotal = read("useTotal")
  const exported = read("exports")
  const ending = read("ending")
  const domestic = num(direct) ? direct : world ? useTotal : num(useTotal) && num(exported) ? useTotal - exported : null
  const keys = world ? ["domestic", "ending"] : ["domestic", "exports", "ending"]
  const values = { domestic, exports: exported, ending }
  const ids = [num(direct) ? "domestic" : "useTotal", "ending", ...(world ? [] : ["exports"])]
  const unit = entry("ending")?.unit
  if (!keys.every((k) => num(values[k]) && values[k] >= 0) || !ids.every((id) => entry(id)?.unit === unit)) return null
  return {
    unit,
    decimals: entry("ending").decimals,
    total: keys.reduce((sum, k) => sum + values[k], 0),
    parts: keys.map((key) => ({ key, value: values[key] })),
  }
}
