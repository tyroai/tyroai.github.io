const ENTRY = /\/assets\/index-[\w-]+\.js/

export function entryOf(html = "") {
  return html.match(ENTRY)?.[0] ?? null
}

export function ownEntry(doc = globalThis.document) {
  if (!doc) return null
  for (const s of doc.querySelectorAll('script[type="module"][src]')) {
    const path = new URL(s.getAttribute("src"), "https://x").pathname
    if (ENTRY.test(path)) return path
  }
  return null
}

export async function pageIsLatest({ doc, fetchImpl = globalThis.fetch } = {}) {
  const mine = ownEntry(doc)
  if (!mine || !fetchImpl) return false
  try {
    const res = await fetchImpl(`/index.html?build-check=${Date.now()}`, { cache: "no-store" })
    if (!res.ok) return false
    return entryOf(await res.text()) === mine
  } catch {
    return false
  }
}
