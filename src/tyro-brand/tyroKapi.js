// Kapı: yönetim panelinden kapatılan ya da bakıma alınan uygulama açılırsa, uygulamanın yerine sakin bir sayfa durur.
// Çerçevesiz, kendi CSS'iyle: satır içi betik (demo/apps/kayitPlugin.mjs) uygulama paketinden önce çizer.
import { tyroBrandSvg } from "./brandSvg.js"
import { PRODUCT_COLORS, PRODUCT_COLORS_DARK } from "./productColors.js"
import { pageEn, tyroApp } from "./tyroApps.js"
import { askAccess, gateOf, MY_ID, onYonetim, yonetim } from "./tyroYonetim.js"

const CSS = `#tyro-kapi{position:fixed;inset:0;z-index:2147480000;display:grid;place-items:center;padding:34px;background:#fff;color:#0b0b12;font:400 16px/1.5 "Onest Variable",Onest,system-ui,sans-serif}
#tyro-kapi[data-dark]{background:#0e0e13;color:#f2f2f6}
#tyro-kapi>div{display:grid;justify-items:center;gap:21px;max-width:28rem;text-align:center}
#tyro-kapi h1{margin:13px 0 0;font-size:26px;line-height:1.25;font-weight:560;letter-spacing:-.01em}
#tyro-kapi p{margin:-8px 0 0;opacity:.72}
#tyro-kapi nav{display:flex;flex-wrap:wrap;justify-content:center;gap:13px;margin-top:8px}
#tyro-kapi button,#tyro-kapi a{min-height:44px;padding:0 21px;border-radius:99px;border:1px solid currentColor;background:none;color:inherit;font:inherit;font-weight:520;text-decoration:none;display:inline-flex;align-items:center;cursor:pointer}
#tyro-kapi [data-ana]{background:#0b0b12;border-color:#0b0b12;color:#fff}#tyro-kapi[data-dark] [data-ana]{background:#f2f2f6;border-color:#f2f2f6;color:#0b0b12}
#tyro-kapi button:disabled{opacity:.6;cursor:default}#tyro-kapi :focus-visible{outline:2px solid #6552c9;outline-offset:3px}`

/** Kapalıysa kapıyı çizer; yetki ya da bakım değişince kendiliğinden açılır, kapanır */
export function guardApp(id) {
  const app = tyroApp(id)
  if (!app || id === "tyro" || id === "admin") return
  const draw = () => {
    const why = gateOf(id), old = document.getElementById("tyro-kapi"), root = document.getElementById("root")
    if (root) root.inert = Boolean(why)
    old?.remove()
    if (!why) return
    const en = pageEn(), dark = localStorage.getItem("tyro-theme") === "dark", y = yonetim(), asked = y.requests.some((r) => r.who === MY_ID && r.app === id)
    const el = document.createElement("section")
    el.id = "tyro-kapi"
    if (dark) el.dataset.dark = ""
    const title = why === "bakim" ? (en ? "Back soon" : "Kısa bir bakım var") : en ? "You don't have access" : "Bu uygulamaya erişimin yok"
    const note = why === "bakim" ? y.closed[id]?.note || (en ? "This app is being updated." : "Uygulama güncelleniyor, verilerin yerinde.") : asked ? (en ? "Your request is waiting for approval." : "Talebin onay bekliyor.") : en ? "Ask your admin to open it." : "Yöneticinden açmasını isteyebilirsin."
    el.innerHTML = `<style>${CSS}</style><div>${tyroBrandSvg({ height: 34, product: app.word, ink: dark ? "#f2f2f6" : "#0b0b12", color: (dark ? PRODUCT_COLORS_DARK : PRODUCT_COLORS)[app.word] })}<h1></h1><p></p><nav></nav></div>`
    el.querySelector("h1").textContent = title
    el.querySelector("p").textContent = note
    const nav = el.querySelector("nav"), link = (href, text, main) => { const a = document.createElement("a"); a.href = href; a.textContent = text; if (main) a.dataset.ana = ""; nav.append(a) }
    if (why === "yetki" && !asked) { const b = document.createElement("button"); b.type = "button"; b.dataset.ana = ""; b.textContent = en ? "Request access" : "Erişim iste"; b.onclick = () => askAccess(id); nav.append(b) }
    link("/", en ? "Back to tyro" : "tyro'ya dön", why === "bakim" || asked)
    link("/tyroadmin/", en ? "Admin panel" : "Yönetim paneli")
    document.documentElement.append(el)
  }
  draw()
  onYonetim(draw)
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", draw)
}
