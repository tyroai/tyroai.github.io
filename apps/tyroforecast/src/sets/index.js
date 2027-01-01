// Veri setleri: ana uygulamadaki yedi setin tahmin yüzü. Ürün ailesi, mevsim, fiyat duyarlılığı ve geçmişe gömülü olaylar
// setten gelir; modelin kendisi hepsinde aynıdır. Seçim bütün tyro uygulamalarında ortaktır (`demo-dataset`).
import { FAMILIES as FAM, PRODUCTS as MAIN, TRY_PER_USD } from "@tyro/world"
import { datasetId } from "@tyro/world/datasets.js"
import { MAIN_SET, SETS } from "./sets.js"

const MARKUP = 1.38, id = SETS[datasetId()] ? datasetId() : "ana", raw = id === "ana" ? MAIN_SET : SETS[id]
/** Yıllık ciro (Mn ₺) ve birim maliyetten haftalık hacim ağırlığı: karışım doğrudan paradan yazılır */
const weightOf = (usd, mn) => (mn * 1e6) / 52 / (usd * TRY_PER_USD * MARKUP) / 150000

export const SET = { ...raw, id, key: (k) => (id === "ana" ? k : `${k}.${id}`) }
export const PRODUCTS = raw.products
  ? raw.products.map(([code, name, family, usd, mn, shape]) => ({ code, name, family, group: family, usd, weight: weightOf(usd, mn), shape }))
  : MAIN.map((p) => ({ ...p, shape: raw.sack.includes(p.code) ? "torba" : "kova" }))
export const FAMILIES = id === "ana" ? FAM : [...new Set(PRODUCTS.map((p) => p.family))]
export const KIN = raw.families
/** Miktarın adı ve ekrana yazılan katı: motor "ton" birimini binde bir tutar, adetli setler bunu geri açar */
export const QTY = raw.qty ?? { name: "ton", k: 1, per: "kg" }
