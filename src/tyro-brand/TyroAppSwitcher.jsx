import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { TyroBrandWord, TyroOrbMark } from "./TyroBrand.jsx"
import { PRODUCT_COLOR, PRODUCT_COLOR_DARK, PRODUCT_COLORS, PRODUCT_COLORS_DARK } from "./productColors.js"
import { TYRO_APPS, appHint, openApps, pageEn } from "./tyroApps.js"
import { openTyroApp, warmTyroApp } from "./tyroPassage.js"

/**
 * Logonun sağındaki uygulama geçişi: ok düğmesi, macOS menüsü gibi yarı saydam bulanık panel; her satırda
 * uygulamanın kendi logosu ve tek satır açıklaması. Küre zaten her logonun "o"su: solda ayrıca tekrarlanmaz.
 * Seçili satır bulunulan uygulamanın ışığında durur; üstüne gelinen satır kendi ışığını gösterir.
 * Seçim tyro geçişiyle açar (`tyroPassage`). Bağımsız stil: her uygulamada aynı görünür, `.dark` ve
 * `data-ty-theme="dark"` altında koyulaşır, metni sayfanın dilindedir.
 * `mark={26}`: dar kenar çubuğunda küre düğmenin kendisi olur (altında aynı ok). `navigate`: uygulama içi yol
 * (ana uygulamada tyro ticket) yönlendiriciyle açılsın diye.
 */
const WIDTH = 272
const CSS = `
.tys-btn{display:inline-grid;place-items:center;width:24px;height:24px;flex:none;margin:0 0 0 auto;padding:0;border:0;border-radius:7px;background:transparent;
  color:inherit;opacity:.62;cursor:pointer;transition:background .15s,opacity .15s}
.tys-btn:hover,.tys-btn[aria-expanded=true]{background:color-mix(in srgb,currentColor 12%,transparent);opacity:1}
.tys-btn:focus-visible{outline:2px solid var(--ty-light,#7c5cff);outline-offset:2px}
.tys-btn[data-mark]{display:grid;justify-items:center;gap:4px;width:auto;height:auto;margin:0;padding:3px 7px 4px;border-radius:14px;opacity:1}
.tys-btn[data-mark]>svg:first-child{transition:transform .28s cubic-bezier(.34,1.4,.5,1)}
.tys-btn[data-mark]>svg:last-child{opacity:.55;transition:opacity .15s}
.tys-btn[data-mark]:hover>svg:first-child{transform:scale(1.08)}
.tys-btn[data-mark]:hover>svg:last-child{opacity:1}
@media (hover:none){.tys-btn{position:relative}.tys-btn:not([data-mark])::after{content:"";position:absolute;inset:-10px}}
.tys-pop{--ink:11,11,18;position:fixed;z-index:2147482000;box-sizing:border-box;width:${WIDTH}px;padding:6px;border-radius:16px;overflow:hidden auto;scrollbar-width:none;
  color:rgb(var(--ink));background:rgba(255,255,255,.84);backdrop-filter:blur(28px) saturate(1.6);-webkit-backdrop-filter:blur(28px) saturate(1.6);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 24px 60px -12px rgba(15,15,30,.28),0 0 0 1px rgba(15,15,30,.08);
  font:400 13px/1.3 "Onest Variable","Inter Variable",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;
  transform-origin:top left;animation:tys-in .18s cubic-bezier(.22,1,.36,1)}
:is(.dark,[data-ty-theme="dark"]) .tys-pop{--ink:243,243,247;color-scheme:dark;background:rgba(28,28,36,.86);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 24px 60px -12px rgba(0,0,0,.8),0 0 0 1px rgba(255,255,255,.09)}
.tys-lbl{padding:8px 12px 4px;font-size:11px;font-weight:600;letter-spacing:.02em;color:rgba(var(--ink),.62)}
.tys-row{--t:var(--tl);position:relative;display:flex;align-items:center;gap:12px;box-sizing:border-box;width:100%;margin:0;padding:10px 12px;border:0;border-radius:11px;background:transparent;
  font:inherit;letter-spacing:inherit;text-align:left;cursor:pointer;color:inherit;transition:background .12s}
:is(.dark,[data-ty-theme="dark"]) .tys-row{--t:var(--td)}
.tys-row:hover,.tys-row:focus-visible{background:color-mix(in srgb,var(--t) 11%,transparent);outline:none}
.tys-row[aria-current=true]{background:radial-gradient(130% 170% at 0% 0%,color-mix(in srgb,var(--t) 22%,transparent),color-mix(in srgb,var(--t) 7%,transparent) 74%);
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--t) 30%,transparent)}
.tys-row[aria-current=true]:focus-visible{box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--t) 62%,transparent)}
.tys-txt{display:grid;gap:6px;min-width:0;flex:1}
.tys-hint{font-size:12px;line-height:1.3;color:rgba(var(--ink),.64);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tys-tick{position:absolute;right:11px;top:9px;color:var(--t)}
@keyframes tys-in{from{opacity:0;transform:scale(.96) translateY(-4px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.tys-pop{animation:none}}
`

let styled = null
function useStyle() {
  useEffect(() => {
    styled ??= document.head.appendChild(document.createElement("style"))
    if (styled.textContent !== CSS) styled.textContent = CSS
  }, [])
}

const Arrows = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M16 3l4 4-4 4M20 7H4M8 21l-4-4 4-4M4 17h16" />
  </svg>
)

export function TyroAppSwitcher({ current, navigate, className = "", mark = 0 }) {
  useStyle()
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState({ x: 0, y: 0, h: 0 })
  const btn = useRef(null)
  const pop = useRef(null)
  const shut = (back) => {
    setOpen(false)
    if (back) btn.current?.focus({ preventScroll: true })
  }

  // Açılınca odak bulunulan uygulamanın satırına geçer: oklar gezdirir, Esc düğmeye döner
  useLayoutEffect(() => {
    if (open) (pop.current?.querySelector("[aria-current=true]") ?? pop.current?.querySelector(".tys-row"))?.focus({ preventScroll: true })
  }, [open])
  useEffect(() => {
    if (!open) return undefined
    const off = (e) => {
      if (pop.current?.contains(e.target) || btn.current?.contains(e.target)) return
      setOpen(false)
    }
    const key = (e) => {
      if (e.key !== "Escape") return
      e.stopPropagation()
      shut(true)
    }
    const away = () => setOpen(false)
    document.addEventListener("pointerdown", off, true)
    document.addEventListener("keydown", key, true)
    window.addEventListener("resize", away)
    return () => {
      document.removeEventListener("pointerdown", off, true)
      document.removeEventListener("keydown", key, true)
      window.removeEventListener("resize", away)
    }
  }, [open])
  const keys = (e) => {
    const rows = [...pop.current.querySelectorAll(".tys-row")]
    const i = rows.indexOf(document.activeElement)
    const to = { ArrowDown: i + 1, ArrowUp: i < 0 ? rows.length - 1 : i - 1, Home: 0, End: rows.length - 1 }[e.key]
    if (to === undefined && e.key !== "Tab") return
    e.preventDefault()
    e.stopPropagation()
    if (e.key === "Tab") shut(true)
    else rows[(to + rows.length) % rows.length].focus()
  }

  const toggle = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const r = btn.current.getBoundingClientRect()
    setAt({ x: Math.max(8, Math.min(r.left - 6, window.innerWidth - WIDTH - 8)), y: r.bottom + 8, h: window.innerHeight - r.bottom - 16 })
    setOpen((v) => !v)
  }

  const pick = (app) => {
    shut(app.id === current)
    if (app.id === current) return
    const home = (a) => !a || a.path === "/" || a.inside // ana uygulamanın içinde mi
    const internal = navigate && home(app) && home(TYRO_APPS.find((a) => a.id === current))
    openTyroApp(app.id, internal ? { go: navigate } : undefined)
  }

  const label = pageEn() ? "Switch app" : "Uygulama değiştir"
  return (
    <>
      <button
        ref={btn}
        type="button"
        className={`tys-btn ${className}`}
        data-mark={mark ? "" : undefined}
        data-tip={open ? undefined : label}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      >
        {mark ? <TyroOrbMark size={mark} /> : null}
        <Arrows size={mark ? 11 : 14} />
      </button>
      {open &&
        createPortal(
          <div ref={pop} className="tys-pop" role="menu" aria-label={pageEn() ? "tyro apps" : "tyro uygulamaları"} style={{ left: at.x, top: at.y, maxHeight: at.h }} onKeyDown={keys}>
            <div className="tys-lbl">{pageEn() ? "tyro apps" : "tyro uygulamaları"}</div>
            {openApps(current).map((app) => {
              const active = app.id === current
              return (
                <button
                  key={app.id}
                  type="button"
                  role="menuitem"
                  className="tys-row"
                  aria-current={active}
                  style={{ "--tl": PRODUCT_COLORS[app.word] ?? PRODUCT_COLOR, "--td": PRODUCT_COLORS_DARK[app.word] ?? PRODUCT_COLOR_DARK }}
                  onPointerEnter={() => active || warmTyroApp(app)}
                  onFocus={() => active || warmTyroApp(app)}
                  onClick={() => pick(app)}
                >
                  <span className="tys-txt">
                    <TyroBrandWord height={14} product={app.word ?? undefined} fixed={false} />
                    <span className="tys-hint">{appHint(app)}</span>
                  </span>
                  {active && (
                    <svg className="tys-tick" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                  )}
                </button>
              )
            })}
          </div>,
          document.body,
        )}
    </>
  )
}
