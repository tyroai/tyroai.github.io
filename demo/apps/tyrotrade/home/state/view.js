// Seçilen görünüm ve çizelge ayarları kalıcı; bakılan gün (at), üstüne gelinen gemi ve haritanın bölgesi geçici.
import { createStore } from "@tyro/ui"

/** { look: "pano"|"gemiler"|"zaman", kind: "rows"|"flow", by: "stage"|"port"|"market", weeks: 14|6 } · akışta: { group: "vessel"|"port", risk: bool } */
export const view = createStore({ weeks: 14, group: "vessel", risk: false, kind: "rows", by: "stage" }, { key: "tyrotrade.view.v1" })
/** { at: ms|null (null: şimdi), hover: gemi kimliği|null, zone: haritanın bölgesi } */
export const moment = createStore({ at: null, hover: null })
