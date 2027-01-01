import { useEffect, useState } from "react"

/** Ekran yerine oturunca bağlanan parçalar: ilk saniyelerde kurulup açılışı bekletmesinler. */
export function Later({ children, after = 3000 }) {
  const [on, set] = useState(false)
  useEffect(() => {
    let idle = 0
    const t = setTimeout(() => {
      if (window.requestIdleCallback) idle = requestIdleCallback(() => set(true), { timeout: 2000 })
      else set(true)
    }, after)
    return () => { clearTimeout(t); if (idle) cancelIdleCallback(idle) }
  }, [after])
  return on ? children : null
}
