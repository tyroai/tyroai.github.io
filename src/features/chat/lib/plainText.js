
const CELL = " · "

function isTableRow(line) {
  const s = line.trim()
  return s.startsWith("|") && s.endsWith("|") && s.length > 2
}

function isTableDivider(line) {
  return /^\s*\|(\s*:?-{2,}:?\s*\|)+\s*$/.test(line)
}

function tableRowToText(line) {
  return line
    .trim()
    .slice(1, -1)
    .split("|")
    .map((c) => c.trim())
    .filter((c) => c !== "")
    .join(CELL)
}

function stripInline(text) {
  return (
    text
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (_, label, url) =>
        !label || label === url ? url : `${label} (${url})`,
      )
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\*\*\*([^*]+)\*\*\*/g, "$1")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/__([^_]+)__/g, "$1")
      .replace(/~~([^~]+)~~/g, "$1")
      .replace(/(^|\s)\*([^*\n]+)\*(?=\s|$|[.,;:!?)])/g, "$1$2")
      .replace(/(^|\s)_([^_\n]+)_(?=\s|$|[.,;:!?)])/g, "$1$2")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/?[a-z][^>]*>/gi, "")
  )
}

export function markdownToPlainText(markdown) {
  const src = String(markdown ?? "").replace(/\r\n?/g, "\n")
  if (!src.trim()) return ""

  const out = []
  let inFence = false

  for (const raw of src.split("\n")) {
    if (/^\s*(```|~~~)/.test(raw)) {
      inFence = !inFence
      continue
    }
    if (inFence) {
      out.push(raw)
      continue
    }

    if (isTableDivider(raw)) continue
    if (isTableRow(raw)) {
      out.push(stripInline(tableRowToText(raw)))
      continue
    }

    let line = raw
    if (/^\s*([-*_]\s*){3,}$/.test(line)) {
      out.push("")
      continue
    }
    line = line.replace(/^\s{0,3}#{1,6}\s+/, "")
    line = line.replace(/^\s*>\s?/, "")
    line = line.replace(/^(\s*)[-*+]\s+/, "$1• ")
    line = line.replace(/^(\s*)(\d+)[.)]\s+/, "$1$2. ")
    out.push(stripInline(line))
  }

  return (
    out
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/[ \t]+$/gm, "")
      .trim()
  )
}
