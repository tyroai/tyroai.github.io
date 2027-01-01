import "@/lib/i18n/tibotReport"
import { useEffect, useRef } from "react"
import { createPortal } from "react-dom"
import { Sheet } from "./Sheet"
import { Slide } from "./Slide"
import "./slides.css"
import "./paper.css"

/**
 * Kâğıt: ekranda görünmez, yazdırırken uygulamanın yerine geçer. Tarayıcının penceresinde "PDF olarak
 * kaydet" seçilir; dosyanın adı raporun adı ve dönemi olur. Kâğıt açık temada basılır.
 */
export default function PrintLayer({ kind, slides, model, scope, asOf, name, onDone }) {
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })
  useEffect(() => {
    const root = document.documentElement
    const dark = root.classList.contains("dark")
    const title = document.title
    let live = true
    const restore = () => {
      if (!live) return
      live = false
      document.title = title
      if (dark) root.classList.add("dark")
      window.removeEventListener("afterprint", finish)
    }
    const finish = () => {
      restore()
      done.current()
    }
    window.addEventListener("afterprint", finish)
    // Yazı tipi hazır olmadan basılmasın.
    document.fonts.ready.then(() => {
      if (!live) return
      if (dark) root.classList.remove("dark")
      document.title = name
      window.print()
    })
    return restore
  }, [name])
  return createPortal(
    <div className="trs-print trp-root" data-kind={kind} aria-hidden="true">
      <style>{`@page{size:A4 ${kind === "deck" ? "landscape" : "portrait"};margin:${kind === "deck" ? "0" : "10mm"}}`}</style>
      {kind === "deck" ? (
        slides.map((key, i) => (
          <div key={key} className="trs-frame">
            <Slide name={key} model={model} scope={scope} at={i} of={slides.length} />
          </div>
        ))
      ) : (
        <div className="trs-frame">
          <Sheet model={model} scope={scope} asOf={asOf} />
        </div>
      )}
    </div>,
    document.body,
  )
}
