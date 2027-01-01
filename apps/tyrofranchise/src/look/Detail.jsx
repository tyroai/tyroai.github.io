// Ayrıntı sayfasının iskeleti kitten gelir. Bayi, müşteri ve ürün aynı düzeni okur.
import { Detail as KitDetail } from "@tyro/ui/work.jsx"
import { setQuery } from "@/state/index.js"
import "./detail.css"

export { useTab } from "@/state/index.js"
export const Detail = (p) => <KitDetail setQuery={setQuery} {...p} />
