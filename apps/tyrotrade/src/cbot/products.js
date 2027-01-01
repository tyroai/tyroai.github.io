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

export const PRODUCT_GROUPS = [
  { id: "grains", labelKey: "cbot.product.group.grains", members: ["corn", "wheat"] },
  { id: "oilseeds", labelKey: "cbot.product.group.oilseeds", members: ["soybean", "soymeal", "soyoil"] },
  { id: "softs", labelKey: "cbot.product.group.softs", members: ["sugar"] },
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
