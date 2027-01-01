export function shareId(url) {
  const b64 = btoa(unescape(encodeURIComponent(url)))
  return `u!${b64.replace(/=+$/, "").replace(/\//g, "_").replace(/\+/g, "-")}`
}
