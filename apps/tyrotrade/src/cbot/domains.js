/**
 * Veri alanı renkleri. Renk kodlaması bir anlam taşır: aynı alan kenar çubuğunda, sayfa başlığında,
 * Dashboard kartında ve grafikte AYNI tonla görünür (HIG: aynı renk aynı şeyi söyler; kenar çubuğu
 * simgesinde sabit renk ancak anlam taşıyorsa kullanılır). Koyu ve açık temada okunacak orta açıklık.
 *
 * Kaynak burası: CSS bu değerleri `--hue` olarak sayfa köküne yazılan satır içi stilden okur.
 */
export const DOMAIN_HUE = {
  brand: "var(--brand-text)",
  wasde: "oklch(0.6 0.17 258)",
  crop: "oklch(0.64 0.16 148)",
  calendar: "oklch(0.74 0.15 78)",
  sales: "oklch(0.65 0.12 200)",
  inspections: "oklch(0.6 0.18 285)",
  cot: "oklch(0.67 0.18 40)",
}

/** Bir alanın CSS değişkenleri: `style={domainStyle("sales")}` sayfa ya da kart köküne verilir. */
export function domainStyle(domain) {
  return { "--hue": DOMAIN_HUE[domain] ?? DOMAIN_HUE.brand }
}

/** Veri setinin kapsam anahtarı → alan (`PRODUCT_COVERAGE` anahtarlarıyla aynı). */
export const COVERAGE_DOMAIN = {
  wasde: "wasde",
  cropProgress: "crop",
  calendar: "calendar",
  exportSales: "sales",
  exportInspections: "inspections",
  cot: "cot",
}
