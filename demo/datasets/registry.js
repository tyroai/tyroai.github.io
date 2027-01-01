// Veri setlerini yükler. Liste ve seçim secim.js'te: alt uygulamalar yalnız onu alır, set dosyalarını taşımaz.
import { DEFAULT_ID } from "./secim.js"
import { tarihci } from "./tarihle.js"

export { DATASETS, DEFAULT_ID, pickDatasetId, switchDataset } from "./secim.js"

const loaders = import.meta.glob("./sets/*.js")

export async function loadDataset(id) {
  const load = loaders[`./sets/${id}.js`] ?? loaders[`./sets/${DEFAULT_ID}.js`]
  return tarihci().gez((await load()).default)
}
