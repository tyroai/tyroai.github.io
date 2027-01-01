// Okunur grafikler kitten gelir; ay sırası bu uygulamanın takvimiyle okunur.
import { Columns as KitColumns } from "@tyro/ui/work.jsx"
import { monthDate } from "@/state/index.js"

export { Bar, Bridge, Trend } from "@tyro/ui/work.jsx"
export const Columns = (p) => <KitColumns dateOf={monthDate} {...p} />
