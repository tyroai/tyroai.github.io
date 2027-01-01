export const DOMAIN_HUE = {
  brand: "var(--brand-text)",
  wasde: "oklch(0.6 0.17 258)",
  crop: "oklch(0.64 0.16 148)",
  calendar: "oklch(0.74 0.15 78)",
  sales: "oklch(0.65 0.12 200)",
  inspections: "oklch(0.6 0.18 285)",
  cot: "oklch(0.67 0.18 40)",
}

export function domainStyle(domain) {
  return { "--hue": DOMAIN_HUE[domain] ?? DOMAIN_HUE.brand }
}

export const COVERAGE_DOMAIN = {
  wasde: "wasde",
  cropProgress: "crop",
  calendar: "calendar",
  exportSales: "sales",
  exportInspections: "inspections",
  cot: "cot",
}
