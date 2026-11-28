import { useEffect, useRef, useState } from "react"
import { domainStyle } from "@/cbot/domains"
import { useLocale } from "@/hooks/useLocale"
import { Rich } from "./Rich"

/** Kaydırma kabı + sayfa sütunu. `domain` alan rengini tüm alt ağaca verir. */
export function Page({ domain = "brand", children, className }) {
  return (
    <div className="cbot-scroll">
      <div className={`cbot-page${className ? ` ${className}` : ""}`} style={domainStyle(domain)}>
        {children}
      </div>
    </div>
  )
}

/**
 * Sayfa başlığı: üstte küçük büyük harfli satır (nokta + yer), büyük başlık, altında düz dilde açıklama.
 * Simge ya da renkli karo YOK: sayfa kimliğini başlık ve yer satırı taşır (Apple Today/Music başlığı gibi).
 * `eyebrow`: metin verilirse marka renginde noktayla yazılır, öğe verilirse olduğu gibi (ör. durum hapı).
 * `about`: metin `**kalın**` işaretli olabilir; öğe de verilebilir.
 *
 * Kaydırınca başlık küçülür, üst satır ve açıklama kapanır, bulanık malzeme içeriğin üstünde kalır
 * (HIG: kontroller içerik üstünde yüzer). Kenar etkisi sayfa tepesindeki 1 px'lik gözcüyle algılanır.
 */
export function PageHeader({ eyebrow, title, about, actions }) {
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
          <h1 className="t-display">{title}</h1>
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
