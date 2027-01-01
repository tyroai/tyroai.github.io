// Kişinin yüzü: fotoğrafı varsa o, yoksa ortak dünyanın çizimi; burada giysi kurumun paletinden gelir.
import { drawPortrait, photoOf } from "@tyro/world/faces.js"
import { pal } from "./palettes.js"

/** Kare SVG metni (size×size) */
export const portraitSvg = ({ name, slug, palette }, { size = 160, dark = false } = {}) => drawPortrait({ name, seed: slug ?? name, q: pal(palette), p: pal(palette, dark) }, size)
/** <img src>: yüklenen ya da bilinen fotoğraf, yoksa portre (data adresi) */
export const portraitUrl = (i, o) => i.photo ?? photoOf(i.name) ?? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(portraitSvg(i, o))}`
