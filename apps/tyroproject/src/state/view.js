// Görünüm tercihleri (kalıcı) ve geçici seçim (önizleme, vurgulanan iplik).
import { createStore } from "@tyro/ui"

/** zoom: hafta | ay | ceyrek · by: kisi | proje | bolum · tight: yalnız sıkışanlar · sort: tarih | risk | butce */
export const view = createStore({ zoom: "ay", by: "kisi", tight: false, sort: "tarih" }, { key: "tyroproject.view.v1" })
/** pr: parlayan ipliğin projesi · preview: Dengele önizlemesi (balance sonucu) ya da null · find: Ekip araması
 * quiet: önizlemeyi TYRO açtı (ışık sönünce o da söner); Tezgâh yazar, başlangıçta yoktur */
export const scene = createStore({ pr: null, preview: null, find: "" })
export const focusProject = (pr) => scene.set((s) => ({ ...s, pr: s.pr === pr ? null : pr }))
