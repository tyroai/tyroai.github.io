// Uygulamanın tarayıcıdaki yüzü: sekmede kendi ışığıyla halkalanan küre, yerli uygulamalarda tarayıcı rengi.
// Tek yerden verilir ki aile aynı çizimi, her üye kendi rengini taşısın.
import { PRODUCT_COLORS } from "./_shared/overlay/src/tyro-brand/productColors.js"

const mix = (hex, to, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + parseInt(to.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("")}`

/** Küre ve ışığı; 16 pikselde de okunsun diye halka kalın, gözler iri. */
export function orbIcon(color) {
  const lit = mix(color, "#ffffff", 0.28)
  const hot = mix(color, "#ffffff", 0.58)
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><defs>` +
    `<radialGradient id="b" cx=".34" cy=".28" r=".85"><stop stop-color="#50505e"/><stop offset=".3" stop-color="#1f1f26"/><stop offset=".7" stop-color="#0c0c10"/><stop offset="1" stop-color="#020203"/></radialGradient>` +
    `<radialGradient id="g" cx=".54" cy=".96" r=".52"><stop stop-color="${hot}" stop-opacity=".95"/><stop offset=".5" stop-color="${lit}" stop-opacity=".42"/><stop offset="1" stop-color="${lit}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="r" x1=".15" y1=".1" x2=".85" y2=".9"><stop stop-color="${hot}"/><stop offset=".45" stop-color="${lit}"/><stop offset="1" stop-color="${color}"/></linearGradient></defs>` +
    `<circle cx="128" cy="128" r="118" fill="url(#b)"/><circle cx="128" cy="128" r="118" fill="url(#g)"/>` +
    `<circle cx="128" cy="128" r="116" fill="none" stroke="url(#r)" stroke-width="20"/>` +
    `<circle cx="99" cy="138" r="21" fill="#fff"/><circle cx="160" cy="138" r="21" fill="#fff"/></svg>`
  )
}

export function appFace(id) {
  const product = id.replace(/^tyro/, "")
  const color = PRODUCT_COLORS[product]
  return {
    name: "tyro-face",
    transformIndexHtml(html) {
      if (!color) return html
      const icon = `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${encodeURIComponent(orbIcon(color))}" />`
      let out = html.replace(/<link rel="icon"[^>]*>/, () => icon)
      // Yerli uygulamalar temayı `data-ty-theme`de taşır; tarayıcının çerçevesi de ilk boyamada aynı zeminde olsun.
      if (/data-ty-app=/.test(out) && !/name="theme-color"/.test(out))
        out = out.replace("<script>\n      try { if (localStorage", '<meta name="theme-color" content="#f4f4f6" />\n    <script>\n      try { if (localStorage').replace('dataset.tyTheme = "dark" }', 'dataset.tyTheme = "dark", document.querySelector("meta[name=theme-color]").content = "#08080b" }')
      return out
    },
  }
}
