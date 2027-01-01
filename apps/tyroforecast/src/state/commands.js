// Menüden ve Sor'dan çalışan komutlar.
import { toast } from "@tyro/ui"
import { planWorld } from "./hooks.js"
import { resetAll } from "./store.js"

export const exportPlan = async () => { const { planXlsx } = await import("../export/plan.js"); await planXlsx(planWorld()); toast("Plan indirildi") }
export const resetDemo = () => resetAll()
