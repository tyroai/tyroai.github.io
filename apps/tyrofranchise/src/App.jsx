// Kabuk: menü, adresler, veri seti, bayi gözü. Ekranlar kendi dosyalarında.
import { lazy, Suspense, useCallback, useEffect, useMemo } from "react"
import Award01Icon from "@hugeicons/core-free-icons/Award01Icon"
import Coins01Icon from "@hugeicons/core-free-icons/Coins01Icon"
import DashboardSquare01Icon from "@hugeicons/core-free-icons/DashboardSquare01Icon"
import EyeIcon from "@hugeicons/core-free-icons/EyeIcon"
import MapsIcon from "@hugeicons/core-free-icons/MapsIcon"
import PackageIcon from "@hugeicons/core-free-icons/PackageIcon"
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon"
import ReceiptTextIcon from "@hugeicons/core-free-icons/ReceiptTextIcon"
import ArrowReloadHorizontalIcon from "@hugeicons/core-free-icons/ArrowReloadHorizontalIcon"
import Store01Icon from "@hugeicons/core-free-icons/Store01Icon"
import UserAdd01Icon from "@hugeicons/core-free-icons/UserAdd01Icon"
import UserMultipleIcon from "@hugeicons/core-free-icons/UserMultipleIcon"
import { go as goTo, sayUndo, Shell, startOver, useKeys, usePhone, useRoute } from "@tyro/ui"
import { SetPicker, setMenu } from "@tyro/ui/SetPicker.jsx"
import { ME } from "@tyro/world"
import { candidate, candidates, customer, kpis, LAST, lookAs, nameOf, PACKAGES, payoutTotals, restart, undo, useSel, view } from "@/state/index.js"
import { useInsights } from "@/state/insights.jsx"
import { useAsk } from "@/state/ask.jsx"
import { tourOf } from "@/state/tour.jsx"
import { DealerPicker, DealerStrip, pickDealer } from "@/state/dealerView.jsx"

const LOADS = [] // açılıştan sonra boşta indirilir: sayfa değişince ekran boş kalmaz
const page = (load, name) => { LOADS.push(load); return lazy(() => load().then((m) => ({ default: m[name] }))) }
const PAGES = {
  genel: page(() => import("@/pages/Overview.jsx"), "Overview"),
  ag: page(() => import("@/pages/Network.jsx"), "Network"),
  enler: page(() => import("@/pages/Top.jsx"), "Top"),
  bayiler: page(() => import("@/pages/Dealers.jsx"), "Dealers"),
  musteriler: page(() => import("@/pages/Customers.jsx"), "Customers"),
  urunler: page(() => import("@/pages/Products.jsx"), "Products"),
  yenileme: page(() => import("@/pages/Renewals.jsx"), "Renewals"),
  hakedis: page(() => import("@/pages/Payouts.jsx"), "Payouts"),
  tahsilat: page(() => import("@/pages/Payments.jsx"), "Payments"),
  adaylar: page(() => import("@/pages/Candidates.jsx"), "Candidates"),
}
const DETAIL = { bayiler: page(() => import("@/pages/DealerPage.jsx"), "DealerPage"), musteriler: page(() => import("@/pages/CustomerPage.jsx"), "CustomerPage"), urunler: page(() => import("@/pages/ProductPage.jsx"), "ProductPage") }
const OLD = { paketler: "urunler" } // eski adresler çalışmaya devam eder

export function App() {
  const { page: raw, parts, query, go } = useRoute("genel"), asked = OLD[raw] ?? raw
  const as = view.use((v) => v.dealer), at = PAGES[asked] && !(as && asked === "adaylar") ? asked : "genel", phone = usePhone()
  const k = useSel(kpis), due = useSel(payoutTotals, LAST), waiting = useSel(candidates).length
  const nav = useMemo(() => [
    { id: "genel", label: "Genel bakış", icon: DashboardSquare01Icon, bar: true },
    { id: "ag", label: "Ağ", icon: MapsIcon },
    { id: "enler", label: "Enler", icon: Award01Icon },
    { id: "bayiler", label: as ? "Dükkânım" : "Bayiler", icon: Store01Icon, count: as ? undefined : k.dealers, bar: true, group: "Satış" },
    { id: "musteriler", label: "Müşteriler", icon: UserMultipleIcon, count: k.biz, bar: true, group: "Satış" },
    { id: "urunler", label: "Ürünler", icon: PackageIcon, group: "Satış" },
    { id: "adaylar", label: "Adaylar", icon: UserAdd01Icon, count: waiting, group: "Satış" },
    { id: "yenileme", label: "Yenileme", icon: RefreshIcon, count: k.soon + k.late, lit: k.late > 0, bar: true, group: "Para" },
    { id: "hakedis", label: "Hakediş", icon: Coins01Icon, count: due.waiting, group: "Para" },
    { id: "tahsilat", label: "Tahsilat", icon: ReceiptTextIcon, group: "Para" },
  ].filter((n) => !as || n.id !== "adaylar"), [k.dealers, k.biz, k.soon, k.late, due.waiting, waiting, as])
  const move = useCallback((id) => goTo(id), [])
  const look = view.use((v) => v.looks?.[at]), tyro = useInsights(), ask = useAsk(), tour = tourOf(at, query.gorunum ?? look)
  useKeys({ "mod+z": () => sayUndo(undo()) })
  useEffect(() => { const id = setTimeout(() => (window.requestIdleCallback ?? ((f) => f()))(() => LOADS.forEach((f) => f())), 1600); return () => clearTimeout(id) }, [])

  const open = asked === at ? (at === "bayiler" && as ? as : parts[1]) : null, name = nav.find((n) => n.id === at)?.label, Detail = open && DETAIL[at]
  const leaf = !open ? null : at === "bayiler" ? nameOf(open) : at === "musteriler" ? customer(open)?.name : at === "urunler" ? PACKAGES.find((p) => p.id === open)?.name : at === "adaylar" ? candidate(open)?.name : at === "hakedis" && parts[2] ? nameOf(parts[2]) : null
  const crumbs = leaf && leaf !== "–" && !(as && at === "bayiler") ? [{ label: name, go: () => go(at === "hakedis" ? `hakedis/${parts[1]}` : at) }, { label: leaf }] : [{ label: name }]
  const menu = [
    as ? { id: "merkez", label: "Merkeze dön", icon: MapsIcon, run: () => lookAs(null) } : { id: "goz", label: "Bayi gözüyle bak", icon: EyeIcon, run: pickDealer },
    { id: "sifirla", label: "Baştan başla", icon: ArrowReloadHorizontalIcon, run: () => startOver("franchise", restart) },
    ...(phone ? ["-", ...setMenu()] : []),
  ]
  const Page = PAGES[at], where = asked === at ? parts : [at]
  return (
    <Shell app="franchise" me={ME} nav={nav} page={at} onGo={move} crumbs={crumbs} tyro={tyro} tour={tour} ask={ask} menu={menu} actions={<SetPicker />}>
      <DealerStrip />
      <Suspense fallback={null}>{Detail && leaf ? <Detail key={open} id={open} query={query} /> : <Page parts={where} query={query} go={go} />}</Suspense>
      <DealerPicker />
    </Shell>
  )
}
