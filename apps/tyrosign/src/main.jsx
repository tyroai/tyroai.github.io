import "@tyro/ui/index.css"
import "./sign.css"
import { mount } from "@tyro/ui"
import { App } from "./App.jsx"
import * as sign from "./state/index.js"

if (import.meta.env.DEV) window.sign = sign // tarayıcıda seçicileri denemek için
mount("sign", <App />)
