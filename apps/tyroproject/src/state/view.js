// Görünüm tercihleri (kalıcı) ve geçici seçim (önizleme, vurgulanan iplik).
import { SET } from "../data/sets.js"
import { createStore } from "@tyro/ui"

const VIEW = { zoom: "ay", by: "kisi", tight: true, looks: {} }
/** looks: sayfanın son görünümü · Tezgâh: zoom hafta | ay | ceyrek, by kisi | proje | bolum, tight yalnız sıkışanlar */
export const view = createStore(VIEW, { key: SET.key("tyroproject.view.v2") })
/** Ekran ayarları ilk hâline → geri alma işlevi */
export const freshView = () => { const was = view.get(); view.set(VIEW); return () => view.set(was) }
/** pr: parlayan ipliğin projesi · preview: Dengele önizlemesi (balance sonucu) ya da null
 * quiet: önizlemeyi TYRO açtı (ışık sönünce o da söner); Tezgâh yazar, başlangıçta yoktur */
export const scene = createStore({ pr: null, preview: null })
export const focusProject = (pr) => scene.set((s) => ({ ...s, pr: s.pr === pr ? null : pr }))
