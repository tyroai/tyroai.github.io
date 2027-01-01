// Açılış ekranı: paket inerken beyaz sayfa yerine uygulamanın zemini ve sakin bir TYRO küresi.
// Satır içidir: ilk boyamada, hiçbir dosya inmeden görünür. Tema aynı anda okunur ki koyu açan beyaz görmesin.
// Kaldırılması `demo/entry.jsx › leaveBootScreen`te; başka bir tyro uygulamasından gelindiyse geçiş perdesi zaten
// küreyi taşır, bu ekran hiç çizilmez.

// Giriş sayfası hep açık, Hakkımızda ve Ekibimiz hep koyu açılır (src/lib/publicPages.js, ThemeProvider).
const THEME = `(function(d){try{var p=location.pathname.replace(/\\/+$/,""),k=/^\\/(about|team)$/.test(p)||p!=="/login"&&(localStorage.getItem("demo-signed-in")==="1")&&localStorage.getItem("tyro-theme")==="dark";if(k)d.classList.add("dark");if(document.querySelector(".tg"))d.setAttribute("data-gecis","")}catch(e){}})(document.documentElement)`

const STYLE = `html{background:#fff}html.dark{background:#0a0a0a;color-scheme:dark}
#tyro-acilis{position:fixed;inset:0;z-index:2147480000;display:grid;place-items:center;background:#fff;transition:opacity .36s cubic-bezier(.3,0,.2,1)}
.dark #tyro-acilis{background:#0a0a0a}
html[data-gecis] #tyro-acilis{display:none}
#tyro-acilis.git{opacity:0;pointer-events:none}
#tyro-acilis svg{width:84px;height:84px;overflow:visible;animation:ta-gel .5s cubic-bezier(.2,.8,.3,1) both;transition:transform .36s cubic-bezier(.3,0,.2,1)}
#tyro-acilis.git svg{transform:scale(1.12)}
#tyro-acilis i{grid-area:1/1;width:220px;height:220px;border-radius:50%;background:radial-gradient(closest-side,rgba(140,112,230,.30),rgba(140,112,230,0));animation:ta-nefes 3.2s ease-in-out infinite}
#tyro-acilis svg{grid-area:1/1}
#tyro-acilis g{transform-origin:128px 138px;animation:ta-goz 3.6s linear 1.1s infinite}
@keyframes ta-gel{from{opacity:0;transform:scale(.86)}}
@keyframes ta-nefes{0%,100%{opacity:.55;transform:scale(.94)}50%{opacity:1;transform:scale(1.06)}}
@keyframes ta-goz{0%,46%,54%,100%{transform:none}50%{transform:scaleY(.08)}}
@media (prefers-reduced-motion:reduce){#tyro-acilis,#tyro-acilis *{animation:none!important;transition:none!important}}`

const ORB =
  `<div id="tyro-acilis" aria-hidden="true"><i></i><svg viewBox="0 0 256 256"><defs>` +
  `<radialGradient id="ta-b" cx=".34" cy=".28" r=".85"><stop stop-color="#50505e"/><stop offset=".3" stop-color="#1f1f26"/><stop offset=".7" stop-color="#0c0c10"/><stop offset="1" stop-color="#020203"/></radialGradient>` +
  `<radialGradient id="ta-g" cx=".54" cy=".98" r=".56"><stop stop-color="#d9ccff" stop-opacity=".95"/><stop offset=".45" stop-color="#9a7df0" stop-opacity=".5"/><stop offset="1" stop-color="#9a7df0" stop-opacity="0"/></radialGradient></defs>` +
  `<circle cx="128" cy="128" r="122" fill="url(#ta-b)"/><circle cx="128" cy="128" r="122" fill="url(#ta-g)"/>` +
  `<g><circle cx="99" cy="138" r="17" fill="#fff"/><circle cx="160" cy="138" r="17" fill="#fff"/></g></svg></div>`

/** Açılışın istediği paketler, kişinin göreceği ekrana göre: girişte giriş, içeride kabuk ve ana sayfa. */
function hints(bundle) {
  const files = Object.values(bundle)
  const pick = (...names) =>
    files
      .filter((f) => f.type === "chunk" && names.some((n) => f.name === n || f.name === `${n}-kit`))
      .flatMap((f) => [f.fileName, ...(f.viteMetadata?.importedCss ?? [])])
  const set = files.find((f) => f.type === "chunk" && /datasets[\\/]sets[\\/]ana\.js$/.test(f.facadeModuleId ?? ""))
  const base = pick("cekirdek", "ortak")
  const lists = { g: pick("oturum"), k: pick("kabuk"), e: pick("ev") }
  return `(function(){try{var p=location.pathname.replace(/\\/+$/,""),s=localStorage,i=s.getItem("demo-signed-in")==="1",L=${JSON.stringify(lists)},l=${JSON.stringify(base)};if(!s.getItem("demo-dataset")&&!/[?&]set=/.test(location.search))l.push(${JSON.stringify(set?.fileName ?? "")});l=l.concat(!i||p==="/login"?/^\\/(about|team)$/.test(p)?[]:L.g:p===""||p==="/myspace"?L.k.concat(L.e):L.k);l.forEach(function(f){if(!f)return;var n=document.createElement("link"),c=/\\.css$/.test(f);n.rel=c?"preload":"modulepreload";if(c)n.as="style";n.crossOrigin="";n.href="/"+f;document.head.appendChild(n)})}catch(e){}})()`
}

export function bootScreen() {
  return {
    name: "tyro-boot-screen",
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        const hint = ctx.bundle ? `\n    <script>${hints(ctx.bundle)}</script>` : ""
        const head = `<style>${STYLE}</style>${hint}\n  </head>`
        const out = html
          .replace(/<meta name="viewport"/, (m) => `<script>${THEME}</script>\n    ${m}`)
          .replace("</head>", () => head)
          .replace(/<div id="root"><\/div>/, (m) => `${m}\n    ${ORB}`)
        if (!out.includes("tyro-acilis") || !out.includes(THEME)) throw new Error("bootScreen: index.html çıpaları tutmadı")
        return out
      },
    },
  }
}
