// "Baştan başla": ailenin kişi menüsündeki aynı davranış. Kararlar, görünüm ve TYRO'nun gördükleri ilk hâline döner; Geri al hepsini geri koyar.
import { setLocale, startOver } from "@tyro/ui"
import { decisions, fresh } from "./decisions.js"
import { moment, view } from "./view.js"
import { lang, tx } from "./words.js"

export function startAgain() {
  setLocale(lang()) // menü, anasayfa hiç açılmadan da basılabilir
  startOver("trade", () => {
    const v = view.get(), m = moment.get(), back = decisions.commit(fresh(), tx("Baştan başla", "Start over"))
    view.set({ weeks: 14, group: "vessel", risk: false, kind: "rows", by: "stage", look: "pano" })
    moment.set({ at: null, hover: null, zone: "dunya" })
    return () => { back(); view.set(v); moment.set(m) }
  })
}
