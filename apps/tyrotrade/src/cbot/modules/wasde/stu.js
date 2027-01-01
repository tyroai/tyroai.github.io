export const STU_FORMULAS = ["published", "total", "world", "country"]

const num = (v) => typeof v === "number" && Number.isFinite(v)

export function ratio(numerator, denominator) {
  if (!num(numerator) || !num(denominator) || !(denominator > 0)) return null
  return (numerator / denominator) * 100
}

export function stuFormula({ published, basis, region }) {
  if (published) return "published"
  if (basis === "domestic") return "total"
  return region === "World" ? "world" : "country"
}

export function stuValue(formula, { ending, domestic, exports, useTotal }) {
  if (formula === "world") return ratio(ending, domestic)
  if (formula === "country") return num(domestic) && num(exports) ? ratio(ending, domestic + exports) : null
  if (formula === "total") {
    if (num(useTotal)) return ratio(ending, useTotal)
    return num(domestic) && num(exports) ? ratio(ending, domestic + exports) : null
  }
  return null
}

export const STU_NEEDS = {
  total: [["ending", "useTotal"], ["ending", "domestic", "exports"]],
  world: [["ending", "domestic"]],
  country: [["ending", "domestic", "exports"]],
}
