// Kabuk: menü, adresler, bayi merceği, bayi gözü. Ekranlar kendi dosyalarında; buraya dokunmadan doldurulur.
import { lazy, Suspense, useCallback, useEffect, useMemo } from "react"
import Coins01Icon from "@hugeicons/core-free-icons/Coins01Icon"
import EyeIcon from "@hugeicons/core-free-icons/EyeIcon"
import NetworkIcon from "@hugeicons/core-free-icons/NetworkIcon"
import PackageIcon from "@hugeicons/core-free-icons/PackageIcon"
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon"
import ReceiptTextIcon from "@hugeicons/core-free-icons/ReceiptTextIcon"
import Store01Icon from "@hugeicons/core-free-icons/Store01Icon"
import UserAdd01Icon from "@hugeicons/core-free-icons/UserAdd01Icon"
import WavesIcon from "@hugeicons/core-free-icons/WavesIcon"
import { Shell, toast, useKeys, useRoute } from "@tyro/ui"
import { ME } from "@tyro/world"
import { candidate, candidates, closeDealer, kpis, LAST, lookAs, nameOf, packages, payoutTotals, restart, undo, useSel, view } from "@/state/index.js"
import { useInsights } from "@/state/insights.jsx"
import { useAsk } from "@/state/ask.jsx"
import { tourOf } from "@/state/tour.jsx"
import { DealerPicker, DealerStrip, pickDealer } from "@/state/dealerView.jsx"

const LOADS = [] // açılıştan sonra boşta indirilir: sayfa değişince sahne boş kalmaz
const page = (load, name) => { LOADS.push(load); return lazy(() => load().then((m) => ({ default: m[name] }))) }
const PAGES = {
  ag: page(() => import("@/pages/Network.jsx"), "Network"),
  bayiler: page(() => import("@/pages/Dealers.jsx"), "Dealers"),
  yenileme: page(() => import("@/pages/Renewals.jsx"), "Renewals"),
  hakedis: page(() => import("@/pages/Payouts.jsx"), "Payouts"),
  tahsilat: page(() => import("@/pages/Payments.jsx"), "Payments"),
  adaylar: page(() => import("@/pages/Candidates.jsx"), "Candidates"),
  paketler: page(() => import("@/pages/Packages.jsx"), "Packages"),
}
const DealerLens = page(() => import("@/lens/Dealer.jsx"), "DealerLens")
const HQ = new Set(["bayiler", "adaylar"]) // yalnız merkezin işi: bayi gözünde menüde yok

export function App() {
  const { page: asked, parts, query, go } = useRoute("ag")
  const as = view.use((v) => v.dealer), at = PAGES[asked] && !(as && HQ.has(asked)) ? asked : "ag"
  const k = useSel(kpis), due = useSel(payoutTotals, LAST), waiting = useSel(candidates).length
  const nav = useMemo(() => [
    { id: "ag", label: "Ağ", icon: NetworkIcon, bar: true },
    { id: "bayiler", label: "Bayiler", icon: Store01Icon, count: k.dealers, bar: true },
    { id: "yenileme", label: "Yenileme", icon: WavesIcon, count: k.soon + k.late, lit: k.late > 0, bar: true },
    { id: "hakedis", label: "Hakediş", icon: Coins01Icon, count: due.waiting, group: "Para", bar: true },
    { id: "tahsilat", label: "Tahsilat", icon: ReceiptTextIcon, group: "Para", bar: !!as },
    { id: "adaylar", label: "Adaylar", icon: UserAdd01Icon, count: waiting, group: "Büyüme" },
    { id: "paketler", label: "Paketler", icon: PackageIcon, group: "Büyüme" },
  ].filter((n) => !as || !HQ.has(n.id)), [k.dealers, k.soon, k.late, due.waiting, waiting, as])
  const move = useCallback((id) => go(id), [go])
  const tyro = useInsights(), ask = useAsk(), tour = tourOf(at)
  useKeys({ "mod+z": () => { const was = undo(); toast(was ? `${was} geri alındı` : "Geri alınacak işlem yok") } })

  useEffect(() => { const id = setTimeout(() => (window.requestIdleCallback ?? ((f) => f()))(() => LOADS.forEach((f) => f())), 1600); return () => clearTimeout(id) }, [])

  const open = asked === at ? parts[1] : null, lens = at === "bayiler" ? open : query.bayi, name = nav.find((n) => n.id === at)?.label
  const leaf = lens ? nameOf(lens) : at === "adaylar" && open ? candidate(open)?.name : at === "paketler" && open ? packages().find((p) => p.id === open)?.name : at === "hakedis" && parts[2] && asked === at ? nameOf(parts[2]) : null
  const crumbs = leaf && leaf !== "–" ? [{ label: name, go: () => (lens ? closeDealer() : go(at === "hakedis" ? `hakedis/${parts[1]}` : at)) }, { label: leaf }] : [{ label: name }]
  const menu = [
    as ? { id: "merkez", label: "Merkeze dön", icon: NetworkIcon, run: () => lookAs(null) } : { id: "goz", label: "Bayi gözüyle bak", icon: EyeIcon, run: pickDealer },
    { id: "sifirla", label: "Demoyu sıfırla", icon: RefreshIcon, run: () => toast("Demo ilk hâlinde", { undo: restart() }) },
  ]
  const Page = PAGES[at]
  return (
    <Shell app="franchise" me={ME} nav={nav} page={at} onGo={move} crumbs={crumbs} tyro={tyro} tour={tour} ask={ask} menu={menu}>
      <DealerStrip />
      <Suspense fallback={null}><Page parts={asked === at ? parts : [at]} query={query} go={go} /></Suspense>
      <Suspense fallback={null}>{lens && nameOf(lens) !== "–" && <DealerLens id={lens} onClose={closeDealer} />}</Suspense>
      <DealerPicker />
    </Shell>
  )
}
