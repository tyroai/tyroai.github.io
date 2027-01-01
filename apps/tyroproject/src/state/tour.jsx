// "Nasıl okunur?": sahnenin üstünde beş ışık. (paket: tezgah)
import { go } from "@tyro/ui"
import { scene, view } from "./index.js"

const loom = (more) => () => { go("tezgah"); scene.set({ pr: null, preview: null }); more?.() }
export const TOUR = [
  { at: "tezgah", before: loom(() => view.set({ tight: false })), text: "Her satır bir kişi, her renk bir proje." },
  { at: "bugun", before: loom(), text: "Küre bugün. Solu dokundu, sağı gevşek. Tutup geçmişe sarın." },
  { at: "kabarma", before: loom(), text: "Payı aşan satır kabarır. İpliği tutup başkasına taşıyın." },
  { at: "dengele", before: loom(), text: "Dengele, kabarmaları en az taşımayla indirir." },
  { at: "irmak", before: () => go("taslar"), text: "Taşı tutup sürükleyin; ona bağlı olanlar birlikte kayar." },
]
