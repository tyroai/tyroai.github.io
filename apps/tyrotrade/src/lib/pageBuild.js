// Açık sayfanın ana paketi canlıdakiyle aynı mı? Servis çalışanı eski kalmış olsa da sayfa
// ağdan yeni HTML'le açılmış olabilir; o durumda "yeni sürüm" kartı yanlış alarmdır.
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

// Sorgu parametresi precache eşleşmesini atlatır: cevap eski çalışanın sakladığı HTML değil,
// sunucunun bugünkü HTML'i. Hata ya da belirsizlikte false: kart gösterilir.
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
