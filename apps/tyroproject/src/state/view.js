// Görünüm tercihleri (kalıcı) ve geçici seçim (önizleme, vurgulanan iplik).
import { createStore } from "@tyro/ui"

const VIEW = { zoom: "ay", by: "kisi", tight: false, sort: "tarih" }, RIVER = { range: "alti", bonds: true, show: "hepsi" }
/** zoom: hafta | ay | ceyrek · by: kisi | proje | bolum · tight: yalnız sıkışanlar · sort: tarih | risk | butce */
export const view = createStore(VIEW, { key: "tyroproject.view.v1" })
/** Taşlar. range: uc | alti | tum · bonds: bağlar · show: hepsi | risk (büyük rakamın saydığı taşlar) | kaydi (sözü bir kez bile ileri atılanlar) */
export const river = createStore(RIVER, { key: "tyroproject.nehir.v2" })
/** Ekran ayarları ilk hâline → geri alma işlevi */
export const freshView = () => { const was = [view.get(), river.get()]; view.set(VIEW); river.set(RIVER); return () => { view.set(was[0]); river.set(was[1]) } }
/** pr: parlayan ipliğin projesi · preview: Dengele önizlemesi (balance sonucu) ya da null · find: Ekip araması
 * quiet: önizlemeyi TYRO açtı (ışık sönünce o da söner); Tezgâh yazar, başlangıçta yoktur */
export const scene = createStore({ pr: null, preview: null, find: "" })
export const focusProject = (pr) => scene.set((s) => ({ ...s, pr: s.pr === pr ? null : pr }))
