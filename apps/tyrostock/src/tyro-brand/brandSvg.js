import { TYR, WORDMARK } from "./tyroWordmark.js"
import { STROKE, WORD_GAP, productPath } from "./productWord.js"

/**
 * Logonun DURAĞAN SVG metni ("tyro" + ürün adı): React olmayan yerler için (ör. yazdırma penceresi).
 * Çizim `TyroBrandWord` ile aynı; küre obsidyen görünümde, sade.
 */
export function tyroBrandSvg({ height = 24, product, color = "#3f434b", ink = "#0b0b12" } = {}) {
  const { box, orb } = WORDMARK
  const word = product ? productPath(product, orb.cx + orb.r + WORD_GAP + STROKE / 2) : null
  const width = (word ? word.right + STROKE / 2 + 4 : WORDMARK.right) - box.x
  const { cx, cy, r } = orb
  const segs = word
    ? `<g fill="none" stroke="${color}" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round">${word.segs
        .map((s) => `<path d="${s.d}" transform="translate(${s.x} 0)"/>`)
        .join("")}</g>`
    : ""
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${width} ${box.h}" height="${height}" width="${(height * width) / box.h}" style="overflow:visible"><defs><radialGradient id="tyb" gradientUnits="userSpaceOnUse" cx="${cx - 0.34 * r}" cy="${cy - 0.42 * r}" r="${1.72 * r}"><stop offset="0" stop-color="#4b4b58"/><stop offset=".26" stop-color="#23232a"/><stop offset=".6" stop-color="#0e0e12"/><stop offset="1" stop-color="#020203"/></radialGradient></defs><path d="${TYR}" fill="${ink}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#tyb)"/><circle cx="${cx - 0.21 * r}" cy="${cy + 0.11 * r}" r="${0.129 * r}" fill="#fff"/><circle cx="${cx + 0.23 * r}" cy="${cy + 0.11 * r}" r="${0.129 * r}" fill="#fff"/>${segs}</svg>`
}
