import { useMemo } from "react"
import { cardUrl } from "../state/links.js"
import { bannerSvg } from "./banner.js"
import { ratioOf, surfaceSvg } from "./svg.js"

export * from "./banner.js"
export * from "./svg.js"

const Draw = ({ svg, ratio, label, className = "", style }) => <span className={`sg-face ${className}`} role={label === "" ? undefined : "img"} aria-hidden={label === "" || undefined} aria-label={label || undefined} style={{ aspectRatio: ratio, ...style }} dangerouslySetInnerHTML={{ __html: svg }} />
/** Ekranda yüzey: kabının genişliğini doldurur, oranını korur. Karekodun adresini kendisi koyar. */
export function Surface({ identity: i, surface, dark, bleed, title, sub, url, label, className, style }) {
  const link = url ?? (surface === "card-back" || surface === "badge" ? cardUrl(i.id) : undefined)
  const svg = useMemo(() => surfaceSvg(i, surface, { dark, bleed, title, sub, url: link }), [i, surface, dark, bleed, title, sub, link])
  return <Draw svg={svg} ratio={ratioOf(surface)} label={label ?? i.name} className={className} style={style} />
}
/** Kartvizit yüzü: side "front" | "back" */
export const CardFace = ({ side = "front", ...rest }) => <Surface surface={`card-${side}`} {...rest} />
/** Afiş (600×150 oranında) */
export function Banner({ campaign, lang, dark, className, style }) {
  const svg = useMemo(() => bannerSvg(campaign, { lang, dark }), [campaign, lang, dark])
  return <Draw svg={svg} ratio={4} label={campaign.title} className={className} style={style} />
}
