import "@tyro/ui/index.css"
import "./app.css"
import { giveFaces, mount } from "@tyro/ui"
import { faceOf } from "@tyro/world"
import { App } from "./App.jsx"

if (import.meta.env.DEV) import("./state/index.js").then((s) => { window.__fr = s }) // denetim: konsolda __fr.kpis()
giveFaces(faceOf)
mount("franchise", <App />)
