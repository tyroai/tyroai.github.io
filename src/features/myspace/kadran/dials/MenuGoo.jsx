import { useId, useLayoutEffect, useState } from "react"
import "./menuGoo.css"

// Damlanın çıktığı yer: menünün üst ortası, kürenin alt kenarı hizası (küre açıkken kalkık).
const SOURCE_Y = -10

/**
 * Küre menüsünün YAPIŞKAN açılışı: her çipin arkasında renkli bir damla küreden çıkıp çipin
 * yerine akar; yan yana yola çıkan damlalar SVG eşik filtresiyle (bulanıklaştır + keskin alfa)
 * birbirinden sıvı gibi kopar. Filtre YALNIZ damla katmanında — çiplerin yazısı net kalır. Damlalar
 * çip belirince söner, katman gizlenir: filtrenin içinde sürekli hareket yok (`performance.md`).
 * Ölçü açılışta bir kez (`offset*`: dönüşümsüz yerleşim).
 */
export function MenuGoo({ menuRef, open }) {
  const fid = `kd-goo-${useId().replace(/:/g, "")}`
  const [drops, setDrops] = useState(null)
  useLayoutEffect(() => {
    const menu = menuRef.current
    if (!open || !menu) return
    const sx = menu.offsetWidth / 2
    // Yerleşim ölçülüp boyanmadan önce çizilir (ölçü DOM'dan).
    setDrops(
      [...menu.querySelectorAll(".im-c")].map((c) => {
        const x = c.offsetLeft
        const y = c.offsetTop
        const w = c.offsetWidth
        const h = c.offsetHeight
        return {
          key: c.dataset.key,
          tone: c.dataset.tone,
          i: c.style.getPropertyValue("--i"),
          r: c.style.getPropertyValue("--r"),
          box: { left: x, top: y, width: w, height: h },
          dx: `${sx - (x + w / 2)}px`,
          dy: `${SOURCE_Y - (y + h / 2)}px`,
        }
      }),
    )
  }, [open, menuRef])
  if (!open || !drops) return null
  return (
    <div className="im-goo" aria-hidden="true">
      <svg width="0" height="0" focusable="false">
        <filter id={fid} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" />
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
        </filter>
      </svg>
      <div className="im-goo-f" style={{ filter: `url(#${fid})` }}>
        <span className="im-goo-src" />
        {drops.map((d) => (
          <span
            key={d.key}
            className="im-goo-d"
            data-tone={d.tone}
            style={{ ...d.box, "--i": d.i, "--r": d.r, "--dx": d.dx, "--dy": d.dy }}
          />
        ))}
      </div>
    </div>
  )
}
