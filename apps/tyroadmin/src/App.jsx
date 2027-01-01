// Kabuk: menü, adresler, küre, tur, Sor. Ekranlar kendi dosyalarında.
import { lazy, Suspense, useCallback, useEffect, useMemo } from "react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import ArrowReloadHorizontalIcon from "@hugeicons/core-free-icons/ArrowReloadHorizontalIcon"
import DashboardSquare01Icon from "@hugeicons/core-free-icons/DashboardSquare01Icon"
import HierarchySquare01Icon from "@hugeicons/core-free-icons/HierarchySquare01Icon"
import Login03Icon from "@hugeicons/core-free-icons/Login03Icon"
import Settings01Icon from "@hugeicons/core-free-icons/Settings01Icon"
import SquareLock02Icon from "@hugeicons/core-free-icons/SquareLock02Icon"
import UserMultipleIcon from "@hugeicons/core-free-icons/UserMultipleIcon"
import { go as goTo, sayUndo, Shell, startOver, useKeys, usePhone, useRoute } from "@tyro/ui"
import { SetPicker, setMenu } from "@tyro/ui/SetPicker.jsx"
import { ME } from "@tyro/world"
import { errorOf, openErrors, requests, restart, tellSet, undo, userOf, useSel, view } from "@/state/index.js"
import { useInsights } from "@/state/insights.jsx"
import { useAsk } from "@/state/ask.jsx"
import { tourOf } from "@/state/tour.jsx"
import "@/look/look.css"

const LOADS = [] // açılıştan sonra boşta indirilir: sayfa değişince ekran boş kalmaz
const page = (load, name) => { LOADS.push(load); return lazy(() => load().then((m) => ({ default: m[name] }))) }
const PAGES = {
  genel: page(() => import("@/pages/Overview.jsx"), "Overview"),
  kullanicilar: page(() => import("@/pages/People.jsx"), "People"),
  yetkiler: page(() => import("@/pages/Access.jsx"), "Access"),
  organizasyon: page(() => import("@/pages/Org.jsx"), "Org"),
  oturumlar: page(() => import("@/pages/Sessions.jsx"), "Sessions"),
  hatalar: page(() => import("@/pages/Errors.jsx"), "Errors"),
  ayarlar: page(() => import("@/pages/Settings.jsx"), "Settings"),
}
const DETAIL = { kullanicilar: page(() => import("@/pages/PersonPage.jsx"), "PersonPage"), hatalar: page(() => import("@/pages/ErrorPage.jsx"), "ErrorPage") }

export function App() {
  const { page: asked, parts, query, go } = useRoute("genel"), at = PAGES[asked] ? asked : "genel", phone = usePhone()
  const waiting = useSel(requests).length, broken = useSel(openErrors).length
  const nav = useMemo(() => [
    { id: "genel", label: "Genel bakış", icon: DashboardSquare01Icon, bar: true },
    { id: "kullanicilar", label: "Kullanıcılar", icon: UserMultipleIcon, bar: true, group: "Kişiler" },
    { id: "yetkiler", label: "Yetkiler", icon: SquareLock02Icon, count: waiting || undefined, lit: waiting > 0, bar: true, group: "Kişiler" },
    { id: "organizasyon", label: "Organizasyon", icon: HierarchySquare01Icon, group: "Kişiler" },
    { id: "oturumlar", label: "Oturumlar", icon: Login03Icon, group: "Kayıt" },
    { id: "hatalar", label: "Hatalar", icon: Alert02Icon, count: broken || undefined, bar: true, group: "Kayıt" },
    { id: "ayarlar", label: "Ayarlar", icon: Settings01Icon, group: "Kurulum" },
  ], [waiting, broken])
  const move = useCallback((id) => goTo(id), [])
  const look = view.use((v) => v.looks?.[at]), tyro = useInsights(), ask = useAsk(), tour = tourOf(at, query.gorunum ?? look)
  useKeys({ "mod+z": () => sayUndo(undo()) })
  useEffect(tellSet, [])
  useEffect(() => { const id = setTimeout(() => (window.requestIdleCallback ?? ((f) => f()))(() => LOADS.forEach((f) => f())), 1600); return () => clearTimeout(id) }, [])

  const open = asked === at ? parts[1] : null, name = nav.find((n) => n.id === at)?.label, Detail = open && DETAIL[at]
  const leaf = !open ? null : at === "kullanicilar" ? userOf(open)?.name : at === "hatalar" ? errorOf(open)?.title : null
  const crumbs = leaf ? [{ label: name, go: () => go(at) }, { label: leaf }] : [{ label: name }]
  const menu = [{ id: "sifirla", label: "Baştan başla", icon: ArrowReloadHorizontalIcon, run: () => startOver("admin", restart) }, ...(phone ? ["-", ...setMenu()] : [])]
  const Page = PAGES[at]
  return (
    <Shell app="admin" me={ME} nav={nav} page={at} onGo={move} crumbs={crumbs} tyro={tyro} tour={tour} ask={ask} menu={menu} actions={<SetPicker />}>
      <Suspense fallback={null}>{Detail && leaf ? <Detail key={open} id={open} /> : <Page key={at} />}</Suspense>
    </Shell>
  )
}
