import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { readTheme } from "./lib/hooks.js"

/** Uygulamayı başlat: mount("forecast", <App />) */
export function mount(app, node) {
  const h = document.documentElement
  h.dataset.tyApp = app
  h.dataset.tyTheme = readTheme()
  h.lang = "tr"
  createRoot(document.getElementById("root")).render(<StrictMode>{node}</StrictMode>)
}
