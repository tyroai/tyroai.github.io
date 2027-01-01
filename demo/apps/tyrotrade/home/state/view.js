// Sahnenin görünümü: pencere, dizilim, süzgeç kalıcı; kaydırılan an (at) geçici.
import { createStore } from "@tyro/ui"

/** { weeks: 14|6, group: "vessel"|"port", risk: bool } */
export const view = createStore({ weeks: 14, group: "vessel", risk: false }, { key: "tyrotrade.view.v1" })
/** { at: ms|null (null: şimdi), hover: gemi kimliği|null } */
export const moment = createStore({ at: null, hover: null })
