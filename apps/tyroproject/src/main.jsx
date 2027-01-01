import "@tyro/ui/index.css"
import { giveFaces, mount } from "@tyro/ui"
import { faceOf } from "@tyro/world"
import { App } from "./App.jsx"

giveFaces(faceOf)
mount("project", <App />)
