
const SAFE_CSP = [
  "default-src 'none'",
  "img-src data: blob: https:",
  "media-src data: blob: https:",
  "style-src 'unsafe-inline' https:",
  "font-src data: https:",
  "form-action 'none'",
  "base-uri 'none'",
].join("; ")

const LIVE_CSP = [
  SAFE_CSP,
  "script-src 'unsafe-inline' 'unsafe-eval' https: blob: data:",
  "connect-src https: blob: data:",
  "worker-src blob:",
  "frame-src https:",
].join("; ")

export const HTML_SANDBOX = {
  safe: "allow-popups allow-popups-to-escape-sandbox",
  live: "allow-scripts allow-popups allow-popups-to-escape-sandbox",
}

export const HTML_EXTS = new Set(["html", "htm", "xhtml"])

export const liveHtmlItems = new Set()

export function htmlPreviewDoc(html, { scripts = false } = {}) {
  const src = String(html ?? "")
  const csp = scripts ? LIVE_CSP : SAFE_CSP
  const inject = `<meta http-equiv="Content-Security-Policy" content="${csp}"><base target="_blank">`
  const head = /<head\b[^>]*>/i.exec(src)
  if (head)
    return (
      src.slice(0, head.index + head[0].length) + inject + src.slice(head.index + head[0].length)
    )
  const root = /<html\b[^>]*>/i.exec(src)
  if (root)
    return (
      src.slice(0, root.index + root[0].length) +
      `<head>${inject}</head>` +
      src.slice(root.index + root[0].length)
    )
  const doctype = /<!doctype[^>]*>/i.exec(src)
  if (doctype)
    return (
      src.slice(0, doctype.index + doctype[0].length) +
      inject +
      src.slice(doctype.index + doctype[0].length)
    )
  return inject + src
}

export function needsScripts(html) {
  const src = String(html ?? "")
  if (!/<script[\s>]/i.test(src)) return false
  const body = /<body\b[^>]*>([\s\S]*)<\/body>/i.exec(src)?.[1] ?? src
  const text = body
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/\s+/g, "")
  return text.length < 40
}

export function decodeHtml(buffer, contentType = "") {
  const bytes = new Uint8Array(buffer)
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf)
    return new TextDecoder("utf-8").decode(bytes)
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes)
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes)
  const fromHeader = /charset=["']?([\w-]+)/i.exec(contentType)?.[1]
  const sniff = new TextDecoder("utf-8").decode(bytes.slice(0, 2048))
  const fromMeta = /<meta[^>]+charset\s*=\s*["']?([\w-]+)/i.exec(sniff)?.[1]
  for (const label of [fromHeader, fromMeta, "utf-8"]) {
    if (!label) continue
    try {
      return new TextDecoder(label).decode(bytes)
    } catch {
    }
  }
  return new TextDecoder("utf-8").decode(bytes)
}
