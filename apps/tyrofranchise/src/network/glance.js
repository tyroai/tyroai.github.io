// Bakış: TYRO bir yeri gösterirken levha oraya yaklaşır; ışık sönünce eski yerine döner. Adresi değiştirmez.
import { createStore, go } from "@tyro/ui"
import { setQuery } from "@/state/index.js"

export const glance = createStore({ dealer: null, plate: null })
/** Ağ sayfasına git, bugüne dön ve verilen bayiye ya da ile yaklaş (ışık adımının `before`'u) */
export const visit = (where) => () => {
  if (!/^#?\/?ag(\?|$)/.test(window.location.hash)) go("ag", { gorunum: "kabartma" })
  setQuery({ gorunum: "kabartma", m: null, il: null, bayi: null, bolge: null, olcu: null }); glance.set({ dealer: null, plate: null, ...where })
}
