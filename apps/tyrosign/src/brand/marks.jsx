// Şirket işaretleri: 64'lük karede küreden türeyen, tek renk çalışan geometri (çizimleri shapes.js'te).
import { company } from "@tyro/world"
import { SHAPES } from "./shapes.js"

export { SHAPES }
export const MARKS = Object.entries(SHAPES).filter(([, s]) => !s.past).map(([companyId, s]) => ({ companyId, name: s.name, company: company(companyId).short }))

/** İşaretin iç çizimi (64×64 kutu), başka bir SVG'nin içine gömmek için: `<g transform=…>${markInner("TYBO", "#c00")}</g>` */
export function markInner(companyId, color = "currentColor") {
  const s = SHAPES[companyId] ?? SHAPES.TYTC, [px, py] = s.push ? [s.push * Math.sin(Math.PI / 3) * 0.6, -s.push * Math.cos(Math.PI / 3) * 0.6] : [0, 0]
  const one = s.d.map((d) => `<path fill="${color}" fill-rule="evenodd" d="${d}"/>`).join("")
  if (s.turns) return s.turns.map((a) => `<g transform="rotate(${a} 32 32) translate(${px} ${py}) translate(32 32) scale(${s.scale}) translate(-32 -32)">${one}</g>`).join("")
  return s.turn ? `<g transform="rotate(${s.turn} 32 32)">${one}</g>` : one
}
/** Bağımsız SVG metni. ground verilirse yuvarlak köşeli kendi zemininde (koyu postada güvenli hâl) */
export function markSvg(companyId, { color = "#000000", size = 64, ground = null, pad = ground ? 14 : 0 } = {}) {
  const v = 64 + pad * 2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${-pad} ${-pad} ${v} ${v}">${ground ? `<rect x="${-pad}" y="${-pad}" width="${v}" height="${v}" rx="${v * 0.22}" fill="${ground}"/>` : ""}${markInner(companyId, color)}</svg>`
}
/** Ekranda işaret: rengi yazı rengini izler */
export function Mark({ company: id, size = 32, color = "currentColor", title, className, style }) {
  return <svg className={className} style={style} width={size} height={size} viewBox="0 0 64 64" role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title} dangerouslySetInnerHTML={{ __html: markInner(id, color) }} />
}
/** İşaret + şirket adı yan yana (ad canlı yazı): tyro kalın, iş kolu ince */
export function Lockup({ company: id, size = 28, color = "currentColor", ink = "inherit" }) {
  const [head, ...rest] = company(id).short.split(" ")
  return <span style={{ display: "inline-flex", alignItems: "center", gap: size * 0.32, color: ink, fontWeight: 620, fontSize: size * 0.58, letterSpacing: "-0.025em", whiteSpace: "nowrap" }}><Mark company={id} size={size} color={color} /><span>{head} <span style={{ fontWeight: 340 }}>{rest.join(" ")}</span></span></span>
}
