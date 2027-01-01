// Posta gözü: her programın imzaya yaptığı gerçek müdahale. Eski Outlook (Word motoru) köşe yuvarlamaz, yenisi yuvarlar; koyu temada her biri rengi başka çevirir, görsele hiçbiri dokunmaz.
export const CLIENTS = [
  { id: "outlook", label: "Yeni Outlook", dark: "#1f1f1f" }, { id: "klasik", label: "Eski Outlook", dark: "#1f1f1f" }, { id: "gmail", label: "Gmail", dark: "#131314" }, { id: "apple", label: "Apple Posta", dark: "#1e1e20" }, { id: "phone", label: "Telefon", dark: "#000000" },
]
const parse = (c) => { if (!c) return null; const s = c.trim(); let m = s.match(/^#([\da-f]{3}|[\da-f]{6})$/i); if (m) { const h = m[1].length === 3 ? [...m[1]].map((x) => x + x).join("") : m[1]; return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) } m = s.match(/^rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)(?:[,/ ]+([\d.]+))?/); return m && m[4] !== "0" ? [+m[1], +m[2], +m[3]] : null }
const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const x = Math.max(r, g, b), n = Math.min(r, g, b), l = (x + n) / 2, d = x - n; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)), h = x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l] }
const css = ([h, s, l]) => `hsl(${h.toFixed(0)} ${(s * 100).toFixed(0)}% ${(l * 100).toFixed(1)}%)`
const RULE = {
  // Bütünüyle ters çevirir: açık zemin koyulur, koyu yazı açılır, renk canlılığı düşer
  outlook: { text: ([h, s, l]) => [h, s * 0.82, l < 0.6 ? 0.96 - l * 0.62 : l], ground: ([h, s, l]) => [h, s * 0.55, l > 0.45 ? 0.94 - l * 0.8 : l] },
  // Yazıyı okunur kılar, renkli zemini koyultur
  gmail: { text: ([h, s, l]) => [h, s * 0.9, Math.max(l, 0.7)], ground: ([h, s, l]) => [h, s * 0.7, l > 0.6 ? 0.16 : l * 0.72] },
  // Yalnız koyu, renksiz yazıya ve beyaza yakın zemine dokunur
  apple: { text: ([h, s, l]) => (l < 0.42 ? [h, s * 0.5, 1 - l * 0.7] : [h, s, Math.max(l, 0.56)]), ground: ([h, s, l]) => (l > 0.82 ? [h, s * 0.3, 0.13] : [h, s, l]) },
}
RULE.phone = RULE.apple; RULE.klasik = RULE.outlook
const cache = new Map()
/** İmza HTML'i → o programda göründüğü hâl */
export function through(html, client, dark) {
  const k = `${client}${dark}`, hit = cache.get(k)
  if (hit?.html === html) return hit.out
  const t = document.createElement("template"); t.innerHTML = html
  const r = RULE[client]
  for (const el of t.content.querySelectorAll("*")) {
    if (client === "klasik") el.style.removeProperty("border-radius")
    if (!dark || el.nodeName === "IMG") continue
    const c = parse(el.style.color), b = parse(el.style.backgroundColor || el.getAttribute("bgcolor"))
    if (c) el.style.color = css(r.text(hsl(c)))
    if (b) { const q = css(r.ground(hsl(b))); el.style.backgroundColor = q; if (el.hasAttribute("bgcolor")) el.removeAttribute("bgcolor") }
    for (const side of ["Top", "Right", "Bottom", "Left"]) { const q = parse(el.style[`border${side}Color`]); if (q) el.style[`border${side}Color`] = css(r.ground(hsl(q).map((v, i) => (i === 2 && v > 0.6 ? 0.8 : v)))) }
  }
  const out = t.innerHTML; cache.set(k, { html, out })
  return out
}
