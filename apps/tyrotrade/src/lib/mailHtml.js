
const SEALED_PIXEL =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"

const SEALED_MIN_PX = 64

function declaredSize(tag) {
  let best = 0
  const attr = /\s(?:width|height)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi
  let m
  while ((m = attr.exec(tag))) {
    const v = Number.parseFloat(m[1] ?? m[2] ?? m[3] ?? "")
    if (Number.isFinite(v)) best = Math.max(best, v)
  }
  const css = /(?:width|height)\s*:\s*([\d.]+)\s*px/gi
  while ((m = css.exec(tag))) {
    const v = Number.parseFloat(m[1])
    if (Number.isFinite(v)) best = Math.max(best, v)
  }
  return best
}

const PLAIN_PX = /^\s*(\d+(?:\.\d+)?)\s*(?:px)?\s*$/i

function declaredBox(tag) {
  const read = (name) => {
    const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i"))
    const px = (m?.[1] ?? m?.[2] ?? m?.[3] ?? "").match(PLAIN_PX)
    const v = px ? Math.round(Number.parseFloat(px[1])) : 0
    return v > 0 ? Math.min(v, 4000) : 0
  }
  const w = read("width")
  const h = read("height")
  return w && h ? { w, h } : null
}

function boxPixel({ w, h }) {
  return `data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27${w}%27 height=%27${h}%27 viewBox=%270 0 ${w} ${h}%27/%3E`
}

export function sealUnloadableImages(html) {
  if (!html) return { html, sealed: 0 }
  let sealed = 0
  const out = String(html).replace(/<img\b[^>]*>/gi, (tag) => {
    const src = tag.match(/\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i)
    const value = (src?.[1] ?? src?.[2] ?? src?.[3] ?? "").trim()
    if (/^data:/i.test(value)) return tag
    const size = declaredSize(tag)
    if (size > 0 && size < SEALED_MIN_PX) return ""
    sealed += 1
    const box = declaredBox(tag)
    const pixel = box ? boxPixel(box) : SEALED_PIXEL
    const swapped = src
      ? tag.replace(src[0], ` src="${pixel}"`)
      : tag.replace(/<img/i, `<img src="${pixel}"`)
    return swapped
      .replace(/\ssrcset\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+)/gi, "")
      .replace(/<img/i, `<img data-sealed="${box ? "box" : size ? "" : "wide"}"`)
  })
  return { html: out, sealed }
}

export function stripNetworkHints(html) {
  if (!html) return html
  return String(html)
    .replace(/<link\b[^>]*>/gi, "")
    .replace(/<meta\b[^>]*http-equiv\s*=\s*["']?refresh[^>]*>/gi, "")
}

export function inlineCidImages(html, images) {
  if (!html || !images?.length) return html
  const byCid = new Map(
    images.filter((i) => i.contentId).map((i) => [i.contentId.toLowerCase(), i.dataUrl]),
  )
  const names = images.map((i) => i.name.toLowerCase()).filter(Boolean)
  const byName = new Map(
    images
      .filter((i) => i.name && names.filter((n) => n === i.name.toLowerCase()).length === 1)
      .map((i) => [i.name.toLowerCase(), i.dataUrl]),
  )
  if (!byCid.size && !byName.size) return html
  return html.replace(/(["'(])cid:([^"')\s]+)(["')])/gi, (whole, open, cid, close) => {
    let key
    try {
      key = decodeURIComponent(cid)
    } catch {
      key = cid
    }
    const lower = key.toLowerCase()
    const hit = byCid.get(lower) ?? byCid.get(cid.toLowerCase()) ?? byName.get(lower.split("@")[0])
    return hit ? `${open}${hit}${close}` : whole
  })
}

export function unifyBold(html) {
  if (!html) return html
  return String(html).replace(/<(\/?)strong(?=[\s>/])/gi, "<$1b")
}
