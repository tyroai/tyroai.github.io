/**
 * CBOT ürün kaydı — Faz 1 ürünleri: mısır, buğday, soya (+ küspe, yağ), şeker.
 *
 * `PRODUCT_COVERAGE` hangi veri setinin hangi ürünü yayınladığını söyler; kapsam dışı ürün
 * "veri yok" diye AÇIKÇA gösterilir (örn. şekerde Crop Progress yok), sıfır çizilmez.
 */
export const PRODUCTS = ["corn", "wheat", "soybean", "soymeal", "soyoil", "sugar"]

export const DEFAULT_PRODUCT = "corn"

export const PRODUCT_LABEL_KEY = {
  corn: "cbot.product.corn",
  wheat: "cbot.product.wheat",
  soybean: "cbot.product.soybean",
  soymeal: "cbot.product.soymeal",
  soyoil: "cbot.product.soyoil",
  sugar: "cbot.product.sugar",
}

/** Ürün seçicideki gruplar; soya üç üyeli. */
export const PRODUCT_GROUPS = [
  { id: "corn", labelKey: "cbot.product.corn", members: ["corn"] },
  { id: "wheat", labelKey: "cbot.product.wheat", members: ["wheat"] },
  { id: "soy", labelKey: "cbot.product.group.soy", members: ["soybean", "soymeal", "soyoil"] },
  { id: "sugar", labelKey: "cbot.product.sugar", members: ["sugar"] },
]

export const PRODUCT_COVERAGE = {
  wasde: PRODUCTS,
  cot: PRODUCTS,
  cropProgress: ["corn", "wheat", "soybean"],
  exportSales: ["corn", "wheat", "soybean", "soymeal", "soyoil"],
  exportInspections: ["corn", "wheat", "soybean"],
  calendar: ["corn", "wheat", "soybean"],
}

export const isProduct = (id) => PRODUCTS.includes(id)
