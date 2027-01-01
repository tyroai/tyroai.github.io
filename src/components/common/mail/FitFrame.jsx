import { useEffect, useRef, useState } from "react"

export function FitFrame({ title, html, className }) {
  const ref = useRef(null)
  const [height, setHeight] = useState(null)

  useEffect(() => {
    const frame = ref.current
    if (!frame) return undefined
    let observer = null
    let scale = 1
    let width = 0
    const fitWidth = () => {
      const root = frame.contentDocument?.documentElement
      const body = frame.contentDocument?.body
      if (!root || !body) return
      body.style.removeProperty("width")
      body.style.removeProperty("transform")
      width = root.clientWidth
      const wide = root.scrollWidth
      scale = wide > width + 2 ? Math.max(0.25, width / wide) : 1
      root.style.overflow = "hidden"
      if (scale === 1) return
      body.style.width = `${wide}px`
      body.style.transformOrigin = "0 0"
      body.style.transform = `scale(${scale})`
    }
    const measure = () => {
      const root = frame.contentDocument?.documentElement
      const body = frame.contentDocument?.body
      if (!root || !body) return
      if (root.clientWidth !== width) fitWidth()
      const box = scale === 1 ? root : body
      setHeight(Math.ceil(box.getBoundingClientRect().height))
    }
    const onLoad = () => {
      observer?.disconnect()
      fitWidth()
      measure()
      const win = frame.contentWindow
      const root = frame.contentDocument?.documentElement
      const RO = win?.ResizeObserver ?? window.ResizeObserver
      if (root && RO) {
        observer = new RO(measure)
        observer.observe(root)
      }
    }
    frame.addEventListener("load", onLoad)
    if (frame.contentDocument?.readyState === "complete" && frame.contentDocument.body?.firstChild)
      onLoad()
    return () => {
      frame.removeEventListener("load", onLoad)
      observer?.disconnect()
    }
  }, [html])

  return (
    <iframe
      ref={ref}
      title={title}
      sandbox="allow-popups allow-popups-to-escape-sandbox allow-same-origin"
      scrolling="no"
      className={className}
      style={{ height: height ? `${height}px` : "70dvh" }}
      srcDoc={html}
    />
  )
}
