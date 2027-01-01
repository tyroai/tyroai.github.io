import "@tyro/ui/index.css"
import "./app.css"
import { mount } from "@tyro/ui"
import { App } from "./App.jsx"

if (import.meta.env.DEV) import("./state/index.js").then((s) => { window.__fr = s }) // denetim: konsolda __fr.kpis()
mount("franchise", <App />)
