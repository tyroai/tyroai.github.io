// Veri seti seçimi bütün tyro uygulamalarında ortaktır: ana uygulamanın defteri (demo/datasets/secim.js) burada da geçer.
import { DATASETS, DEFAULT_ID, pickDatasetId } from "../../../demo/datasets/secim.js"

let id
/** Açılıştaki set; bir kez okunur, sayfa yenilenene kadar değişmez */
export const datasetId = () => (id ??= typeof window === "undefined" ? DEFAULT_ID : pickDatasetId())
export { DATASETS, switchDataset } from "../../../demo/datasets/secim.js"
