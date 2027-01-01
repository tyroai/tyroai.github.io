/**
 * Ürün adının rengi. Uygulamanın İÇİNDE çağıran temadan verir (`color="var(--…)"`), böylece tema değişince
 * ad da değişir; menü ve geçişte (uygulama dışında) buradaki sabit ton kullanılır.
 */
export const PRODUCT_COLOR = "#5b4bb8"
export const PRODUCT_COLORS = {
  forecast: "#bd6a00",
  stock: "#0d8a6a",
  project: "#6552c9",
  sign: "#d4401f",
  trade: "#0077b6",
  franchise: "#b02a63",
  ticket: "#5c7a1f",
}
/** Koyu zeminde aynı ışığın açılmış tonu (kitin koyu temasındaki `--ty-light` ile aynı) */
export const PRODUCT_COLOR_DARK = "#a08bff"
export const PRODUCT_COLORS_DARK = {
  forecast: "#eda23a",
  stock: "#35c397",
  project: "#9583ff",
  sign: "#ff6d4b",
  trade: "#3cb0ee",
  franchise: "#ee6a9d",
  ticket: "#a6c45a",
}
