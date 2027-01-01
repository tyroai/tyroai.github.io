import { Suspense, lazy, useEffect, useMemo, useState } from "react"
import ArrowReloadHorizontalIcon from "@hugeicons/core-free-icons/ArrowReloadHorizontalIcon"
import CheckListIcon from "@hugeicons/core-free-icons/CheckListIcon"
import DartIcon from "@hugeicons/core-free-icons/DartIcon"
import FileExportIcon from "@hugeicons/core-free-icons/FileExportIcon"
import Flower01Icon from "@hugeicons/core-free-icons/Flower01Icon"
import GitCompareIcon from "@hugeicons/core-free-icons/GitCompareIcon"
import PaintBucketIcon from "@hugeicons/core-free-icons/PaintBucketIcon"
import PrismIcon from "@hugeicons/core-free-icons/PrismIcon"
import SunriseIcon from "@hugeicons/core-free-icons/SunriseIcon"
import { ME } from "@tyro/world"
import { Orb, Shell, startOver, usePhone, useRoute } from "@tyro/ui"
import { SetPicker, setMenu } from "@tyro/ui/SetPicker.jsx"
import { store, view } from "./state/store.js"
import { planWorld, useProductLens } from "./state/hooks.js"
import { fixesOf } from "./state/exam.js"
import { exportPlan, resetDemo } from "./state/commands.js"
import { insightsOf } from "./state/insights.jsx"
import { askOf } from "./state/ask.jsx"
import { tourOf } from "./state/tour.jsx"

const PAGES = {
  ufuk: lazy(() => import("./pages/Overview.jsx")),
  urunler: lazy(() => import("./pages/Products.jsx")),
  nedenler: lazy(() => import("./pages/Causes.jsx")),
  mevsim: lazy(() => import("./pages/Season.jsx")),
  senaryolar: lazy(() => import("./pages/Scenarios.jsx")),
  plan: lazy(() => import("./pages/Plan.jsx")),
  isabet: lazy(() => import("./pages/Accuracy.jsx")),
}
const ProductLens = lazy(() => import("./lens/Product.jsx"))
const Wait = <div className="fc-wait"><Orb size={44} mood="think" /></div>

export function App() {
  const { page: asked, go } = useRoute("ufuk"), page = PAGES[asked] ? asked : "ufuk", Page = PAGES[page]
  const s = store.use(), look = view.use().looks?.[page], w = planWorld(s), lens = useProductLens(), phone = usePhone()
  // İlk çizim beklemesin: sınav ve içgörüler ekran geldikten sonra hesaplanır
  const [awake, wake] = useState(false)
  useEffect(() => { const id = setTimeout(() => wake(true), 250); return () => clearTimeout(id) }, [])
  // Adımlar arasında sayfa değişir: her adım kendi sayfasına kendisi gider
  const tyro = useMemo(() => (awake ? insightsOf(w, s.levers).map((x) => ({ ...x, before: () => { if (x.page && !window.location.hash.startsWith(`#/${x.page}`)) go(x.page); x.before?.() } })) : []), [awake, w, s.levers, go])
  const ask = useMemo(() => askOf(w, go), [w, go]), tour = useMemo(() => tourOf(page, w, look), [page, w, look])
  const fixes = useMemo(() => (awake ? fixesOf(w).length : 0), [awake, w])
  const short = w.months().filter((m) => m.value < m.target * 0.97).length
  const nav = [
    { id: "ufuk", label: "Genel bakış", icon: SunriseIcon, bar: true },
    { id: "urunler", label: "Ürünler", icon: PaintBucketIcon, bar: true },
    { id: "nedenler", label: "Nedenler", icon: PrismIcon },
    { id: "mevsim", label: "Mevsim", icon: Flower01Icon },
    { id: "senaryolar", label: "Senaryolar", icon: GitCompareIcon, count: s.scenarios.length, group: "Plan", bar: true },
    { id: "plan", label: "Plan", icon: CheckListIcon, count: short, lit: short > 0, group: "Plan", bar: true },
    { id: "isabet", label: "Doğruluk", icon: DartIcon, count: fixes, group: "Plan" },
  ]
  const menu = [
    { id: "xlsx", label: "Planı indir", icon: FileExportIcon, run: exportPlan },
    { id: "bas", label: "Baştan başla", icon: ArrowReloadHorizontalIcon, run: () => startOver("forecast", resetDemo) },
    ...(phone ? ["-", ...setMenu()] : []),
  ]
  const crumbs = [{ label: nav.find((n) => n.id === page).label, go: lens.close }, ...(lens.item ? [{ label: lens.item.name }] : [])]
  return (
    <Shell app="forecast" me={ME} nav={nav} page={page} onGo={go} crumbs={crumbs} menu={menu} actions={<SetPicker />} tyro={tyro} tour={tour} ask={ask}>
      <Suspense fallback={Wait}><Page /></Suspense>
      {lens.item && <Suspense fallback={null}><ProductLens item={lens.item} region={lens.region} onClose={lens.close} /></Suspense>}
    </Shell>
  )
}
