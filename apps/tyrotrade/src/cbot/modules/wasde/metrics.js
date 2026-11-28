/**
 * WASDE kalem kataloğu. Sıra tablodaki görünüm sırasıdır (alan → arz → kullanım → stok → fiyat);
 * kaynak dosya kalemleri alfabetik tuttuğundan sıralama burada kurulur. `names`: kaynaktaki
 * yazımlar (küçük harf). `sub`: bir üst kalemin alt kırılımı (girintili çizilir). `product`: kalem
 * yalnız o üründe bu anlamdadır (şekerde "Food" teslimatın altındadır, buğdayda ayrı kullanımdır);
 * `label`: sözlük anahtarı, verilmezse `id`.
 */
export const METRICS = [
  { id: "areaPlanted", names: ["area planted"] },
  { id: "areaHarvested", names: ["area harvested"] },
  { id: "yield", names: ["yield per harvested acre"] },
  { id: "beginning", names: ["beginning stocks"] },
  { id: "production", names: ["production"] },
  { id: "beet", names: ["beet sugar"], sub: true },
  { id: "cane", names: ["cane sugar"], sub: true },
  { id: "florida", names: ["florida"], sub: true },
  { id: "louisiana", names: ["louisiana"], sub: true },
  { id: "texas", names: ["texas"], sub: true },
  { id: "imports", names: ["imports"] },
  { id: "trq", names: ["trq"], sub: true },
  { id: "otherProgram", names: ["other program"], sub: true },
  { id: "nonProgram", names: ["non-program"], sub: true },
  { id: "mexicoImports", names: ["mexico"], sub: true },
  { id: "highTier", names: ["high-tier tariff/other"], sub: true },
  { id: "importsOther", names: ["imports - other"], sub: true },
  { id: "supply", names: ["supply, total", "total supply"] },
  { id: "crush", names: ["crushings", "domestic crush"] },
  { id: "food", names: ["food"] },
  { id: "seed", names: ["seed"] },
  { id: "feedResidual", names: ["feed and residual"] },
  { id: "feed", names: ["domestic feed"] },
  { id: "fsi", names: ["food, seed & industrial"] },
  { id: "ethanol", names: ["ethanol & by-products"], sub: true },
  { id: "residual", names: ["residual"] },
  { id: "disappearance", names: ["domestic disappearance"] },
  { id: "biofuel", names: ["biofuel"], sub: true },
  { id: "ffoi", names: ["food, feed & other industrial"], sub: true },
  { id: "deliveries", names: ["deliveries"] },
  { id: "sugarFood", label: "food", product: "sugar", names: ["food"], sub: true },
  { id: "deliveriesOther", names: ["deliveries - other"], sub: true },
  { id: "misc", names: ["miscellaneous"] },
  { id: "domestic", names: ["domestic, total", "domestic total", "domestic"] },
  { id: "exports", names: ["exports"] },
  { id: "useTotal", names: ["use, total", "total use"] },
  { id: "ending", names: ["ending stocks"] },
  { id: "stu", names: ["stocks to use ratio"] },
  { id: "price", names: ["avg. farm price"] },
]

const BY_NAME = new Map(METRICS.flatMap((m, rank) => m.names.map((n) => [`${m.product ?? "*"}|${n}`, { ...m, rank }])))

/** Kaynak adından katalog kaydı; katalogda olmayan kalem `null` (sona, ham adıyla eklenir). */
export function metricOf(name, product) {
  const n = String(name).trim().toLowerCase()
  return BY_NAME.get(`${product}|${n}`) ?? BY_NAME.get(`*|${n}`) ?? null
}

/** Stok/kullanım türetimi: yerel birimli tablolarda toplam kullanım, metrik tablolarda iç kullanım. */
export const STU_DENOMINATOR = { domestic: "useTotal", metric: "domestic" }
