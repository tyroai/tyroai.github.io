// Menüden ve Sor'dan çalışan komutlar.
import { go, toast } from "@tyro/ui"
import { planWorld } from "./hooks.js"
import { inHand } from "./format.js"
import { CHAIN, approveNext, resetAll, store } from "./store.js"

export const exportPlan = async () => { const { planXlsx } = await import("../export/plan.js"); await planXlsx(planWorld()); toast("Plan indirildi") }
/** "Baştan başla": depo, ekran ayarı ve adresteki süzgeç birlikte ilk hâline döner → geri alma işlevi */
export const resetDemo = () => { const hash = window.location.hash, back = resetAll(); go(hash.replace(/^#\/?/, "").split(/[/?]/)[0] || "ufuk", {}, { replace: true }); return () => { back(); window.location.hash = hash } }
/** Planı zincire yollar; zaten yoldaysa Plan'ı açar */
export const sendPlan = () => { const { step } = store.get().round; go("plan"); if (step === 0) toast("Onaya gönderildi", { undo: approveNext() }); else toast(step >= CHAIN.length ? "Plan onaylı" : `Plan ${inHand(CHAIN[step].person.name.split(" ")[0])}`) }
