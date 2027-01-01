// Kartı baskıdaki gibi iki kalıba ayırır: mürekkep (dört renk) ve ikinci kalıp (yaldız ya da kabartma). 3B kart ve baskı PDF'i aynı ayrımı kullanır.
const low = (s) => s.replace(/\s+/g, " ").trim().toLocaleLowerCase("tr")
/** → { ink: ikinci kalıpsız SVG, plate: siyah üstüne beyaz SVG, tone: işaretin tasarımdaki rengi }. İkinci kalıba işaret (data-ink) ve name verilirse ad girer. over: kalıp mürekkebin üstüne basılır, üstünden geçen yazının yeri boş bırakılır. */
export function split(svg, { name, over } = {}) {
  const parse = () => new DOMParser().parseFromString(svg, "image/svg+xml"), words = name ? [name, ...name.split(" "), name.split(" ").slice(0, -1).join(" ")].map(low) : []
  const pick = (d) => { const all = [...d.querySelectorAll("[data-ink]")]; if (words.length) for (const t of d.querySelectorAll("text")) if (words.includes(low(t.textContent))) all.push(t); return all.filter((x) => !all.some((y) => y !== x && y.contains(x))) }
  const text = (d) => new XMLSerializer().serializeToString(d.documentElement)
  const a = parse(), hex = (x) => ["fill", "stroke"].map((k) => x.getAttribute(k)).find((v) => /^#[0-9a-f]{6}$/i.test(v ?? "")), tone = [...a.querySelectorAll("[data-ink], [data-ink] *")].map(hex).find(Boolean)
  pick(a).forEach((x) => x.remove())
  const b = parse(), keep = new Set()
  for (const x of pick(b)) { for (let p = x; p; p = p.parentElement) keep.add(p); x.querySelectorAll("*").forEach((c) => keep.add(c)) }
  const gaps = over ? [...b.querySelectorAll("text")].filter((t) => !keep.has(t)) : []
  for (const t of gaps) { for (let p = t; p; p = p.parentElement) keep.add(p); t.setAttribute("fill", "#000"); t.setAttribute("stroke", "#000"); t.setAttribute("stroke-width", "0.14") }
  for (const x of [...b.documentElement.querySelectorAll("*")]) {
    if (x.closest("defs, clipPath, mask, style")) continue
    if (!keep.has(x)) { x.remove(); continue }
    if (gaps.includes(x)) continue
    for (const k of ["fill", "stroke"]) { const v = x.style?.[k] || x.getAttribute(k); if (v && v !== "none") { x.style?.removeProperty(k); x.setAttribute(k, "#fff") } }
    if (x.tagName === "text" && !x.getAttribute("fill")) x.setAttribute("fill", "#fff")
  }
  const [vx, vy, vw, vh] = b.documentElement.getAttribute("viewBox").split(/[\s,]+/), r = b.createElementNS("http://www.w3.org/2000/svg", "rect")
  for (const [k, v] of [["x", vx], ["y", vy], ["width", vw], ["height", vh], ["fill", "#000"]]) r.setAttribute(k, v)
  b.documentElement.prepend(r)
  return { ink: text(a), plate: text(b), tone }
}
/** Yaldızda ad da parlar; Damga'da yalnız dev işaret, yoksa ad onun içinde kaybolur */
export const plateName = (i) => (i.paper === "yaldiz" && i.card !== "damga" ? i.name : undefined)
