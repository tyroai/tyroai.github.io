// Görünüm tercihleri (kalıcı).
import { SET } from "../data/sets.js"
import { createStore } from "@tyro/ui"

const VIEW = { looks: {} }
/** looks: sayfanın son görünümü */
export const view = createStore(VIEW, { key: SET.key("tyroproject.view.v2") })
/** Ekran ayarları ilk hâline → geri alma işlevi */
export const freshView = () => { const was = view.get(); view.set(VIEW); return () => view.set(was) }
