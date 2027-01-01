
let originalTitle = null
let originalIconHref = null

function iconLink() {
  if (typeof document === "undefined") return null
  return document.querySelector('link[rel~="icon"]')
}

export function setTitleBadge(count, label) {
  if (typeof document === "undefined") return
  if (originalTitle === null) originalTitle = document.title
  document.title = `(${count}) ${label} · ${originalTitle}`

  const link = iconLink()
  if (link) {
    if (originalIconHref === null) originalIconHref = link.getAttribute("href")
    link.setAttribute("href", `${import.meta.env.BASE_URL}favicon-badge.svg`)
  }
}

export function clearTitleBadge() {
  if (typeof document === "undefined") return
  if (originalTitle !== null) {
    document.title = originalTitle
    originalTitle = null
  }
  const link = iconLink()
  if (link && originalIconHref !== null) {
    link.setAttribute("href", originalIconHref)
    originalIconHref = null
  }
}
