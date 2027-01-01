
const MAP = [
  ["--logo-tone", "--brand-logo-2"],
  ["--logo-tone-deep", "--brand-logo-3"],
  ["--logo-curve", "--brand-logo-5"],
]

const hasPalette = (selector, id) =>
  selector.includes(`[data-palette="${id}"]`) || selector.includes(`[data-palette=${id}]`)

export function pickLogoTones(rules, id, dark) {
  const found = {}
  for (const rule of rules) {
    for (const selector of rule.selectorText.split(",")) {
      if (!hasPalette(selector, id)) continue
      if (selector.includes(".dark") && !dark) continue
      for (const name of MAP.flat()) {
        const value = rule.style.getPropertyValue(name).trim()
        if (value) found[name] = value
      }
    }
  }
  const tones = {}
  for (const [own, brand] of MAP) {
    const value = found[own] ?? found[brand]
    if (value) tones[own] = value
  }
  return Object.keys(tones).length === MAP.length ? tones : undefined
}

function collect(list, out) {
  for (const rule of list) {
    if (rule.selectorText !== undefined) out.push(rule)
    else if (rule.cssRules) collect(rule.cssRules, out)
  }
}

export function documentRules() {
  const out = []
  for (const sheet of document.styleSheets) {
    try {
      collect(sheet.cssRules, out)
    } catch {
    }
  }
  return out
}

export function logoTonesFor(id, dark) {
  if (typeof document === "undefined" || !id) return undefined
  return pickLogoTones(documentRules(), id, dark)
}
