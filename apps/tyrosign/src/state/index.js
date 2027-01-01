import { useSyncExternalStore } from "react"
import { ME } from "@tyro/world"
import { store, view } from "./store.js"
import { identity } from "./select.js"

export { canRedo, canUndo, change, looks, redoLast, resetAll, store, undoLast, view } from "./store.js"
export { BRAND0, D, OFFICES, officeById, ORDER0, roleEn, SEEDS, bySlug, T } from "./world.js"
export * from "./select.js"
export * from "./actions.js"
export * from "./signals.js"
export * from "./health.js"
export * from "./links.js"
export { fullness, hint, live, SAMPLE, tidy } from "./tidy.js"
/** Kayıt değişince yeniden çiz; ardından seçicileri doğrudan çağır: `useSign(); const c = counts()` */
export const useSign = () => useSyncExternalStore(store.subscribe, store.get)
/** Kişinin canlı kimliği (varsayılan: Ömer) */
export const useIdentity = (id = ME.id) => { useSign(); return identity(id) }
export const useView = () => useSyncExternalStore(view.subscribe, view.get)
