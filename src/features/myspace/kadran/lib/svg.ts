/**
 * Kadranların SVG'si elle kurulur (React ağacı değil): kadran dakikada bir ve gezinirken her
 * karede yeniden çizilir; yüzlerce yay ve tik için React uzlaştırması gereksiz iş. Kadran yüzleri
 * (`dials/*`) yalnız bu yardımcıyla öğe ekler.
 */
const NS = "http://www.w3.org/2000/svg"

export type Attrs = Record<string, string | number | null | undefined>

/** SVG öğesi kurar, nitelikleri yazar (null/undefined atlanır), verilirse ebeveyne ekler. */
export function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  parent?: Element | null,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null) continue
    node.setAttribute(k, String(v))
  }
  if (parent) parent.appendChild(node)
  return node
}

/** Öğenin içini boşaltır (yeniden çizimden önce). */
export function clear(node: Element | null): void {
  if (node) node.textContent = ""
}

/** Kimlikle grup: yoksa kurar (`parent`in sonuna ya da `before`dan önce). */
export function group(svg: SVGSVGElement, id: string, cls?: string, before?: Element | null) {
  let g = svg.querySelector<SVGGElement>(`#${CSS.escape(id)}`)
  if (!g) {
    g = el("g", { id, class: cls })
    if (before) svg.insertBefore(g, before)
    else svg.appendChild(g)
  }
  return g
}
