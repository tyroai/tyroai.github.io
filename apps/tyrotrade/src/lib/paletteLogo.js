/**
 * Başka bir paletin logo tonları. Uygulama geçişi menüsü (`AppSwitcher`) iki uygulamanın
 * simgesini yan yana çizer ve her biri KENDİ uygulamasının temasını taşımalı; palet renkleri ise
 * yalnız `<html>`deki `data-palette`e bağlı (`:root[data-palette="…"]` kuralları), yani başka bir
 * paletin tonunu çizmek için kökü çevirmek gerekirdi — bu bütün ekranda renk geçişi başlatır.
 *
 * Tonlar paletin CSS kurallarından OKUNUR (tek doğruluk kaynağı stil dosyası; burada ikinci bir
 * renk tablosu yok): `--logo-tone` · `--logo-tone-deep` · `--logo-curve` varsa o (Green Garden'ın
 * kurumsal renkleri), yoksa `--brand-logo-2/3/5`. Koyu temada `.dark[data-palette]` kuralları da
 * girer (Black'te logo beyaz). Bulunamazsa `undefined`: simge bulunduğu temayı izler.
 */

const MAP = [
  ["--logo-tone", "--brand-logo-2"],
  ["--logo-tone-deep", "--brand-logo-3"],
  ["--logo-curve", "--brand-logo-5"],
]

// Küçültülmüş CSS tırnağı atabilir (`[data-palette=black]`): ikisi de eşleşir.
const hasPalette = (selector, id) =>
  selector.includes(`[data-palette="${id}"]`) || selector.includes(`[data-palette=${id}]`)

/**
 * Saf çekirdek: `rules` düz kural listesi (`{ selectorText, style: { getPropertyValue } }`),
 * belge sırasında; sonraki kural önceki aynı özelliği ezer.
 */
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

/** Belgedeki bütün stil kuralları (`@media`/`@layer` içindekiler dahil); okunamayan sayfa atlanır. */
export function documentRules() {
  const out = []
  for (const sheet of document.styleSheets) {
    try {
      collect(sheet.cssRules, out)
    } catch {
      // Başka kökenli stil sayfası: kuralları okunamaz.
    }
  }
  return out
}

/** `<svg style>`a verilecek satır içi değişkenler; `undefined` ise simge bulunduğu temayı izler. */
export function logoTonesFor(id, dark) {
  if (typeof document === "undefined" || !id) return undefined
  return pickLogoTones(documentRules(), id, dark)
}
