import { tyroBrandSvg } from "@/tyro-brand/brandSvg.js";
import { PRODUCT_COLORS } from "@/tyro-brand/productColors.js";
import wordPng from "./tyro-trade.png?inline";

/**
 * Dışa aktarılan sunumların (HTML, PDF, PowerPoint) tyro kimliği. Kaynak her belgeye kendi simge logosunu
 * gömüyordu; tyro'da küre yazının "o"su olduğundan tek parça yazı logosu yeter, ayrı simge konmaz.
 */

/** Küre, küçük boy kesimi (`public/favicon.svg` ile aynı çizim): sekme simgesi ve sayfa üst bilgisi. */
const ORB =
  `<defs><radialGradient id="tyoB" gradientUnits="userSpaceOnUse" cx="86.5" cy="76.8" r="209.8">` +
  `<stop offset="0" stop-color="#4b4b58"/><stop offset=".26" stop-color="#23232a"/>` +
  `<stop offset=".6" stop-color="#0e0e12"/><stop offset="1" stop-color="#020203"/></radialGradient></defs>` +
  `<circle cx="128" cy="128" r="122" fill="url(#tyoB)"/>` +
  `<circle cx="102.4" cy="141.4" r="22" fill="#fff"/><circle cx="156.1" cy="141.4" r="22" fill="#fff"/>`;

export const ORB_SYMBOL = `<symbol id="tyroMark" viewBox="0 0 256 256">${ORB}</symbol>`;

export const ORB_FAVICON = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">${ORB}</svg>`,
)}`;

export const WORD_SVG = tyroBrandSvg({ product: "trade", color: PRODUCT_COLORS.trade });

/** PowerPoint SVG'yi her sürümde çizmiyor: aynı logonun saydam PNG'si (1292 × 253). */
export const WORD_PNG_B64 = wordPng.slice(wordPng.indexOf(",") + 1);
export const WORD_PNG_RATIO = 1292 / 253;
