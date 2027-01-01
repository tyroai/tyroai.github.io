import { useEffect, useRef, useState } from "react"
import { domainStyle } from "@/cbot/domains"
import { useLocale } from "@/hooks/useLocale"
import { Rich } from "./Rich"

export function Page({ domain = "brand", children, className }) {
  return (
    <div className="cbot-scroll">
      <div className={`cbot-page${className ? ` ${className}` : ""}`} style={domainStyle(domain)}>
        {children}
      </div>
    </div>
  )
}

export function PageHeader({ eyebrow, title, hideTitle = false, about, actions }) {
  const { locale } = useLocale()
  const sentinel = useRef(null)
  const [stuck, setStuck] = useState(false)

  useEffect(() => {
    const el = sentinel.current
    if (!el || typeof IntersectionObserver === "undefined") return undefined
    const io = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting), {
      root: el.closest(".cbot-scroll"),
      threshold: 0,
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <>
      <div ref={sentinel} className="cbot-sentinel" aria-hidden="true" />
      <header className="cbot-head" data-stuck={stuck}>
        <div className="cbot-head-main">
          {eyebrow ? (
            <div className="cbot-fold">
              <div className="cbot-kicker" lang={locale}>
                {typeof eyebrow === "string" ? (
                  <>
                    <span className="cbot-dot" aria-hidden="true" />
                    {eyebrow}
                  </>
                ) : (
                  eyebrow
                )}
              </div>
            </div>
          ) : null}
          <h1 className={hideTitle ? "sr-only" : "t-display"}>{title}</h1>
          {about ? (
            <div className="cbot-fold">
              <p className="cbot-head-about">{typeof about === "string" ? <Rich>{about}</Rich> : about}</p>
            </div>
          ) : null}
        </div>
        {actions ? <div className="cbot-head-actions">{actions}</div> : null}
      </header>
    </>
  )
}
