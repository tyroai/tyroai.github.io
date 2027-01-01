import "@tyro/ui/index.css"
import "./sign.css"
import { giveFaces, mount } from "@tyro/ui"
import { faceOf } from "@tyro/world"
import { App } from "./App.jsx"
import * as sign from "./state/index.js"

if (import.meta.env.DEV) window.sign = sign // tarayıcıda seçicileri denemek için
giveFaces(faceOf)
mount("sign", <App />)
