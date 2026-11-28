import { createRoot } from "react-dom/client"
import { TyroBrandWord, TyroOrbMark } from "./TyroBrand.jsx"
import { tyroApp } from "./tyroApps.js"

/**
 * tyro uygulamaları arası geçiş: tam ekran, sakin bir perde; ortada parlayan küre, altında uygulamanın
 * GERÇEK logosu ("tyro forecast") soldan açılarak belirir, ince bir ilerleme çizgisi dolar, sonra sayfa
 * değişir. Bağımsız (kendi kökü ve CSS'i): ana uygulamada da alt uygulamalarda da aynı geçiş.
 * `go`: varsayılan sayfayı o yola götürür; uygulama içi yol (tyro project) için yönlendirici verilir.
 */
const HOLD_MS = 1450
const CSS = `
.tyc{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:#fbfbfd;
  opacity:0;animation:tyc-in .42s cubic-bezier(.22,1,.36,1) forwards;font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
.tyc::before{content:"";position:absolute;inset:-20%;background:
  radial-gradient(38% 32% at 50% 44%,rgba(124,92,255,.16),transparent 70%),
  radial-gradient(30% 26% at 62% 60%,rgba(56,189,248,.10),transparent 70%);
  filter:blur(8px);animation:tyc-drift 3.2s ease-in-out infinite alternate}
.tyc.out{animation:tyc-out .38s cubic-bezier(.4,0,.2,1) forwards}
.tyc-col{position:relative;display:flex;flex-direction:column;align-items:center;gap:26px}
.tyc-orb{position:relative;display:grid;place-items:center;animation:tyc-pop .7s cubic-bezier(.34,1.56,.64,1) both}
.tyc-orb::after{content:"";position:absolute;inset:-26px;border-radius:50%;
  background:radial-gradient(circle,rgba(167,139,250,.38),rgba(167,139,250,0) 68%);animation:tyc-glow 1.6s ease-in-out infinite}
.tyc-orb>svg{position:relative;z-index:1;animation:tyc-float 2.4s ease-in-out infinite}
.tyc-word{color:#0b0b12;opacity:0;clip-path:inset(0 100% 0 0);filter:blur(6px);
  animation:tyc-reveal .8s cubic-bezier(.22,1,.36,1) .28s forwards}
.tyc-sub{display:flex;align-items:center;gap:10px;color:rgba(11,11,18,.48);font-size:13px;letter-spacing:.01em;
  opacity:0;animation:tyc-fade .5s ease .55s forwards}
.tyc-bar{width:148px;height:2px;border-radius:2px;background:rgba(11,11,18,.08);overflow:hidden}
.tyc-bar>i{display:block;height:100%;width:100%;transform-origin:left;transform:scaleX(0);
  background:linear-gradient(90deg,#a78bfa,#7c5cff,#38bdf8);animation:tyc-fill var(--hold) cubic-bezier(.65,0,.35,1) .2s forwards}
@keyframes tyc-in{to{opacity:1}}
@keyframes tyc-out{to{opacity:0;transform:scale(1.015)}}
@keyframes tyc-drift{to{transform:translate3d(2%,-2%,0) scale(1.05)}}
@keyframes tyc-pop{from{opacity:0;transform:scale(.72) translateY(10px)}to{opacity:1;transform:none}}
@keyframes tyc-glow{0%,100%{opacity:.55;transform:scale(.94)}50%{opacity:1;transform:scale(1.06)}}
@keyframes tyc-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes tyc-reveal{to{opacity:1;clip-path:inset(0 0 0 0);filter:blur(0)}}
@keyframes tyc-fade{to{opacity:1}}
@keyframes tyc-fill{to{transform:scaleX(1)}}
@media (prefers-color-scheme:dark){.tyc{background:#07070b}.tyc-word{color:#fff}.tyc-sub{color:rgba(255,255,255,.55)}.tyc-bar{background:rgba(255,255,255,.12)}}
@media (prefers-reduced-motion:reduce){.tyc,.tyc *,.tyc::before{animation-duration:.01s!important;animation-delay:0s!important}}
`

let busy = false

export function openTyroApp(id, { go } = {}) {
  const app = tyroApp(id)
  if (!app || busy) return
  busy = true
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  const hold = reduce ? 250 : HOLD_MS
  const host = document.createElement("div")
  const style = document.createElement("style")
  style.textContent = CSS
  host.appendChild(style)
  const mount = document.createElement("div")
  host.appendChild(mount)
  document.body.appendChild(host)
  const root = createRoot(mount)
  root.render(
    <div className="tyc" role="status" aria-live="polite" style={{ "--hold": `${hold}ms` }}>
      <div className="tyc-col">
        <div className="tyc-orb">
          <TyroOrbMark size={92} />
        </div>
        <div className="tyc-word">
          <TyroBrandWord height={40} product={app.word ?? undefined} fixed={false} />
        </div>
        <div className="tyc-sub">
          <span>bağlanılıyor</span>
          <span className="tyc-bar">
            <i />
          </span>
        </div>
      </div>
    </div>,
  )
  window.setTimeout(() => {
    const done = () => {
      root.unmount()
      host.remove()
      busy = false
    }
    if (go) {
      // Uygulama içi geçiş: yönlendir, perdeyi yumuşakça kaldır.
      go(app.path)
      host.querySelector(".tyc")?.classList.add("out")
      window.setTimeout(done, 420)
    } else {
      window.location.assign(app.path)
      // Sayfa değişmezse (aynı yol) perde kalmasın.
      window.setTimeout(done, 4000)
    }
  }, hold + 200)
}
