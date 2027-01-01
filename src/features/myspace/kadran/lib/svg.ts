const NS = "http://www.w3.org/2000/svg"

export type Attrs = Record<string, string | number | null | undefined>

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

export function clear(node: Element | null): void {
  if (node) node.textContent = ""
}

export function group(svg: SVGSVGElement, id: string, cls?: string, before?: Element | null) {
  let g = svg.querySelector<SVGGElement>(`#${CSS.escape(id)}`)
  if (!g) {
    g = el("g", { id, class: cls })
    if (before) svg.insertBefore(g, before)
    else svg.appendChild(g)
  }
  return g
}
