// Kabuk: menü, adresler, veri seti. Ekranlar kendi dosyalarında.
import { lazy, Suspense, useCallback, useEffect, useMemo } from "react"
import CheckListIcon from "@hugeicons/core-free-icons/CheckListIcon"
import DashboardSquare01Icon from "@hugeicons/core-free-icons/DashboardSquare01Icon"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import Flag02Icon from "@hugeicons/core-free-icons/Flag02Icon"
import FolderLibraryIcon from "@hugeicons/core-free-icons/FolderLibraryIcon"
import Presentation01Icon from "@hugeicons/core-free-icons/Presentation01Icon"
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"
import Wallet01Icon from "@hugeicons/core-free-icons/Wallet01Icon"
import { ME } from "@tyro/world"
import { go as goTo, Shell, startOver, useKeys, usePhone, useRoute } from "@tyro/ui"
import { SetPicker, setMenu } from "@tyro/ui/SetPicker.jsx"
import { HOME, MEMBER, PROJECT, actions, closeLens, usePlan, view } from "@/state/index.js"
import { useAsk } from "@/state/ask.jsx"
import { useInsights } from "@/state/insights.jsx"
import { tourOf } from "@/state/tour.jsx"

const LOADS = [] // açılıştan sonra boşta indirilir: sayfa değişince ekran boş kalmaz
const page = (load, name) => { LOADS.push(load); return lazy(() => load().then((m) => ({ default: m[name] }))) }
const PAGES = {
  genel: page(() => import("@/pages/Overview.jsx"), "Overview"),
  projeler: page(() => import("@/pages/Projects.jsx"), "Projects"),
  gorevler: page(() => import("@/pages/Tasks.jsx"), "Tasks"),
  ekip: page(() => import("@/pages/Team.jsx"), "Team"),
  taslar: page(() => import("@/pages/Stones.jsx"), "Stones"),
  butce: page(() => import("@/pages/Budget.jsx"), "Budget"),
  sunum: page(() => import("@/pages/Report.jsx"), "Report"),
}
const DETAIL = { projeler: page(() => import("@/pages/ProjectPage.jsx"), "ProjectPage"), ekip: page(() => import("@/pages/PersonPage.jsx"), "PersonPage") }
const TaskLens = page(() => import("@/pages/TaskLens.jsx"), "TaskLens"), StoneLens = page(() => import("@/pages/StoneLens.jsx"), "StoneLens")
const KNOWN = { projeler: PROJECT, ekip: MEMBER }

export function App() {
  const { page: raw, parts, query, go } = useRoute(HOME), D = usePlan(), t = D.totals(), phone = usePhone(), at = PAGES[raw] ? raw : raw === "tezgah" ? "ekip" : HOME
  // Eski adresler çalışmaya devam eder: #/tezgah, ?gorunum=atamalar ve mercekler (?proje=, ?kisi=, taslar?sec=)
  useEffect(() => {
    if (raw === "tezgah") go("ekip", { gorunum: "tezgah", ...query }, { replace: true })
    else if (raw === "projeler" && PROJECT.has(query.proje)) go(`projeler/${query.proje}`, null, { replace: true })
    else if (raw === "ekip" && MEMBER.has(query.kisi) && !["tezgah", "atamalar"].includes(query.gorunum)) go(`ekip/${query.kisi}`, null, { replace: true })
    else if (raw === "ekip" && query.gorunum === "atamalar") go("ekip", { ...query, gorunum: "tezgah" }, { replace: true })
    else if (raw === "taslar" && query.sec) go("taslar", { ...query, sec: null, tas: query.sec }, { replace: true })
  }, [raw, query.proje, query.kisi, query.gorunum, query.sec]) // eslint-disable-line
  const nav = useMemo(() => [
    { id: "genel", label: "Genel bakış", icon: DashboardSquare01Icon, bar: true },
    { id: "projeler", label: "Projeler", icon: FolderLibraryIcon, count: t.active + t.waiting, bar: true, group: "İş" },
    { id: "gorevler", label: "Görevler", icon: CheckListIcon, count: D.tasks().filter((x) => !x.done).length, bar: true, group: "İş" },
    { id: "taslar", label: "Kilometre taşları", icon: Flag02Icon, count: t.atRisk, lit: t.atRisk > 0, group: "İş" },
    { id: "ekip", label: "Ekip", icon: UserGroupIcon, count: t.squeezed, lit: t.squeezed > 0, bar: true, group: "Kaynak" },
    { id: "butce", label: "Bütçe", icon: Wallet01Icon, group: "Kaynak" },
    { id: "sunum", label: "Sunum", icon: Presentation01Icon, group: "Kaynak" },
  ], [D]) // eslint-disable-line
  const move = useCallback((id) => goTo(id), []), look = view.use((v) => v.looks?.[at]), tyro = useInsights(), ask = useAsk(), tour = tourOf(at, query.gorunum ?? look)
  useKeys({ "mod+z": (e) => { if (e.shiftKey) actions.redo(); else actions.undo() } })
  useEffect(() => { const id = setTimeout(() => (window.requestIdleCallback ?? ((f) => f()))(() => LOADS.forEach((f) => f())), 1600); return () => clearTimeout(id) }, [])

  const open = raw === at && KNOWN[at]?.has(parts[1]) ? parts[1] : null, Detail = open && DETAIL[at], Page = PAGES[at], name = nav.find((n) => n.id === at).label
  const crumbs = open ? [{ label: name, go: () => go(at) }, { label: KNOWN[at].get(open).name }] : [{ label: name }]
  const menu = [{ id: "excel", label: "Planı Excel'e al", icon: Download04Icon, run: actions.excel }, { id: "sifirla", label: "Baştan başla", icon: RefreshIcon, run: () => startOver("project", actions.reset) }, ...(phone ? ["-", ...setMenu()] : [])]
  return (
    <Shell app="project" me={ME} nav={nav} page={at} onGo={move} crumbs={crumbs} tyro={tyro} tour={tour} ask={ask} menu={menu} actions={<SetPicker />}>
      <Suspense fallback={null}>{Detail ? <Detail key={open} id={open} query={query} /> : <Page at={Math.min(6, Math.max(1, Number(parts[1]) || 1))} />}</Suspense>
      {query.gorev && <Suspense fallback={null}><TaskLens key={query.gorev} id={query.gorev} onClose={closeLens} /></Suspense>}
      {query.tas && !query.gorev && <Suspense fallback={null}><StoneLens key={query.tas} id={query.tas} onClose={closeLens} /></Suspense>}
    </Shell>
  )
}
