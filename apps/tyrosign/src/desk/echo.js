// Yankı imleci: isimliğe yazarken imleç bütün yüzeylerde aynı harfin yanında durur. Tek el, beş yüzey.
const up = (s) => s.toLocaleUpperCase("tr").replace(/\s+/g, " ")
/** Öğenin içinde değeri taşıyan metin düğümleri: [{ node, from, at }] at: düğüm metninin değer içindeki başlangıcı */
export function nodesOf(root, value) {
  const v = up(value.trim()), out = []
  if (!v) return out
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = up(n.nodeValue), s = t.trim()
    if (!s || n.parentElement.closest("input, style, defs, .sgm-echo")) continue
    if (s === v || (v.length > 2 && t.includes(v))) out.push({ node: n, at: 0, from: t.indexOf(v) })
    else if (v.split(" ").includes(s) || (s.length > 2 && v.includes(s))) { const at = v.lastIndexOf(s) === v.indexOf(s) || !out.length ? v.indexOf(s) : v.lastIndexOf(s); if (at === 0 || v[at - 1] === " ") out.push({ node: n, at, from: t.indexOf(s) }) }
  }
  return out
}
const box = (node, i) => { const r = document.createRange(), n = node.nodeValue.length; if (!n) return null; const end = i >= n; r.setStart(node, end ? n - 1 : i); r.setEnd(node, end ? n : i + 1); const b = r.getBoundingClientRect(); return b.height ? { x: end ? b.right : b.left, y: b.top + b.height / 2, h: b.height } : null }
/** Nesnenin gövdesinde imlecin yeri, gövdenin kendi (dönmemiş) koordinatında: { x, y, h } ya da null */
export function caretIn(body, value, index, rot) {
  const r = body.getBoundingClientRect(), a = (-rot * Math.PI) / 180, W = body.offsetWidth, H = body.offsetHeight
  const list = nodesOf(body, value), fits = (o) => index >= o.at && index <= o.at + o.node.nodeValue.trim().length
  for (const o of [...list.filter(fits), ...list.filter((x) => !fits(x)).reverse()]) {
    const b = box(o.node, o.from + Math.max(0, index - o.at))
    if (!b || b.x < r.left || b.x > r.right || b.y < r.top || b.y > r.bottom) continue
    const dx = b.x - (r.left + r.width / 2), dy = b.y - (r.top + r.height / 2)
    return { x: W / 2 + dx * Math.cos(a) - dy * Math.sin(a), y: H / 2 + dx * Math.sin(a) + dy * Math.cos(a), h: Math.max(6, b.h * 0.94 - Math.abs(Math.sin(a)) * 8) }
  }
  return null
}
/** Dokunulan yer bir alanın yazısı mı: { key, index } ya da null */
export function fieldAt(body, fields, cx, cy) {
  for (const [key, value] of Object.entries(fields)) for (const o of nodesOf(body, value)) {
    const r = document.createRange(); r.selectNodeContents(o.node); const b = r.getBoundingClientRect()
    if (cx < b.left - 6 || cx > b.right + 6 || cy < b.top - 5 || cy > b.bottom + 5) continue
    let best = 0, gap = 1e9
    for (let i = 0; i <= o.node.nodeValue.length; i++) { const p = box(o.node, i); if (p && Math.abs(p.x - cx) < gap) { gap = Math.abs(p.x - cx); best = i } }
    return { key, index: Math.max(0, o.at + best - o.from) }
  }
  return null
}
