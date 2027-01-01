/**
 * Ürün adının rengi. Uygulamanın İÇİNDE çağıran temadan verir (`color="var(--…)"`), böylece tema değişince
 * ad da değişir; menü ve geçişte (uygulama dışında) buradaki sabit ton kullanılır.
 */
export const PRODUCT_COLOR = "#5b4bb8"
export const PRODUCT_COLORS = {
  forecast: "#b45c00",
  stock: "#0d8a6a",
  project: "#5a5bd8",
  sign: "#d6421f",
  trade: "#0a76bd",
  franchise: "#c7286a",
  ticket: "#5c7a1f",
  admin: "#46566e",
}
/** Koyu zeminde aynı ışığın açılmış tonu (kitin koyu temasındaki `--ty-light` ile aynı) */
export const PRODUCT_COLOR_DARK = "#a08bff"
export const PRODUCT_COLORS_DARK = {
  forecast: "#f2a93f",
  stock: "#3cc89c",
  project: "#9b9dff",
  sign: "#ff7a5a",
  trade: "#4db6f2",
  franchise: "#f277a8",
  ticket: "#a6c45a",
  admin: "#a9bbd6",
}
