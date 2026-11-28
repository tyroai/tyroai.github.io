import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { TyroBrandWord, TyroOrbMark } from "./TyroBrand.jsx"
import { TYRO_APPS } from "./tyroApps.js"
import { openTyroApp } from "./tyroConnect.jsx"

/**
 * Logonun sağındaki uygulama geçişi (tyraTrade'deki gibi): ok düğmesi, macOS menüsü gibi yarı saydam
 * bulanık panel; her satırda uygulamanın küresi, kendi logosu ve tek satır açıklaması, bulunulan
 * uygulamada onay işareti. Seçim tyro geçiş ekranıyla açar. Bağımsız stil: her uygulamada aynı görünür.
 * `navigate`: uygulama içi yol (ana uygulamada tyro project) yönlendiriciyle açılsın diye.
 */
const CSS = `
.tys-btn{display:inline-grid;place-items:center;width:24px;height:24px;flex:none;margin-left:auto;border:0;border-radius:7px;background:transparent;
  color:rgba(11,11,18,.5);cursor:pointer;transition:background .15s,color .15s}
.tys-btn:hover,.tys-btn[aria-expanded=true]{background:rgba(11,11,18,.06);color:#0b0b12}
.tys-btn:focus-visible{outline:2px solid #7c5cff;outline-offset:2px}
.tys-pop{position:fixed;z-index:2147482000;width:320px;padding:6px;border-radius:18px;
  background:rgba(255,255,255,.82);backdrop-filter:blur(28px) saturate(1.6);-webkit-backdrop-filter:blur(28px) saturate(1.6);
  box-shadow:0 24px 60px -12px rgba(15,15,30,.28),0 0 0 1px rgba(15,15,30,.08);
  font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;
  transform-origin:top left;animation:tys-in .18s cubic-bezier(.22,1,.36,1)}
.tys-lbl{padding:8px 10px 4px;font-size:11px;font-weight:600;letter-spacing:.02em;color:rgba(11,11,18,.45)}
.tys-row{display:flex;align-items:center;gap:12px;width:100%;padding:8px 10px;border:0;border-radius:12px;background:transparent;
  text-align:left;cursor:pointer;color:#0b0b12;transition:background .12s}
.tys-row:hover,.tys-row:focus-visible{background:rgba(11,11,18,.05);outline:none}
.tys-row[aria-current=true]{background:rgba(124,92,255,.09);box-shadow:inset 0 0 0 1px rgba(124,92,255,.28)}
.tys-tile{display:grid;place-items:center;width:36px;height:36px;flex:none;border-radius:10px;background:#fff;
  box-shadow:0 1px 2px rgba(15,15,30,.08),0 0 0 1px rgba(15,15,30,.06)}
.tys-txt{display:grid;gap:3px;min-width:0;flex:1}
.tys-hint{font-size:12px;line-height:1.3;color:rgba(11,11,18,.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tys-tick{flex:none;color:#7c5cff}
@keyframes tys-in{from{opacity:0;transform:scale(.96) translateY(-4px)}to{opacity:1;transform:none}}
@media (prefers-color-scheme:dark){
  .tys-btn{color:rgba(255,255,255,.55)}.tys-btn:hover,.tys-btn[aria-expanded=true]{background:rgba(255,255,255,.08);color:#fff}
  .tys-pop{background:rgba(24,24,30,.82);box-shadow:0 24px 60px -12px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.08)}
  .tys-lbl{color:rgba(255,255,255,.45)}.tys-row{color:#fff}.tys-row:hover{background:rgba(255,255,255,.06)}
  .tys-tile{background:#16161c;box-shadow:0 0 0 1px rgba(255,255,255,.08)}.tys-hint{color:rgba(255,255,255,.55)}}
`

let styled = false
function useStyle() {
  useEffect(() => {
    if (styled) return
    styled = true
    const el = document.createElement("style")
    el.textContent = CSS
    document.head.appendChild(el)
  }, [])
}

export function TyroAppSwitcher({ current, navigate, className = "" }) {
  useStyle()
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState({ x: 0, y: 0 })
  const btn = useRef(null)
  const pop = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const off = (e) => {
      if (pop.current?.contains(e.target) || btn.current?.contains(e.target)) return
      setOpen(false)
    }
    const key = (e) => e.key === "Escape" && setOpen(false)
    document.addEventListener("pointerdown", off, true)
    document.addEventListener("keydown", key)
    return () => {
      document.removeEventListener("pointerdown", off, true)
      document.removeEventListener("keydown", key)
    }
  }, [open])

  const toggle = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const r = btn.current.getBoundingClientRect()
    setAt({ x: Math.max(8, Math.min(r.left - 6, window.innerWidth - 328)), y: r.bottom + 8 })
    setOpen((v) => !v)
  }

  const pick = (app) => {
    setOpen(false)
    if (app.id === current) return
    const internal = navigate && !/^\/tyro/.test(app.path) && window.location.pathname.indexOf("/tyro") !== 0
    openTyroApp(app.id, internal ? { go: navigate } : undefined)
  }

  return (
    <>
      <button
        ref={btn}
        type="button"
        className={`tys-btn ${className}`}
        aria-label="Uygulama değiştir"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 3l4 4-4 4M20 7H4M8 21l-4-4 4-4M4 17h16" />
        </svg>
      </button>
      {open &&
        createPortal(
          <div ref={pop} className="tys-pop" role="menu" style={{ left: at.x, top: at.y }}>
            <div className="tys-lbl">tyro uygulamaları</div>
            {TYRO_APPS.map((app) => {
              const active = app.id === current
              return (
                <button key={app.id} type="button" role="menuitem" className="tys-row" aria-current={active} onClick={() => pick(app)}>
                  <span className="tys-tile">
                    <TyroOrbMark size={22} />
                  </span>
                  <span className="tys-txt">
                    <TyroBrandWord height={14} product={app.word ?? undefined} fixed={false} />
                    <span className="tys-hint">{app.hint}</span>
                  </span>
                  {active && (
                    <svg className="tys-tick" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
