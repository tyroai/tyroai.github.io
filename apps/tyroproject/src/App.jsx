import { Suspense, lazy, useMemo } from "react"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import Flag02Icon from "@hugeicons/core-free-icons/Flag02Icon"
import FlowConnectionIcon from "@hugeicons/core-free-icons/FlowConnectionIcon"
import FolderLibraryIcon from "@hugeicons/core-free-icons/FolderLibraryIcon"
import Presentation01Icon from "@hugeicons/core-free-icons/Presentation01Icon"
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"
import { ME } from "@tyro/world"
import { Shell, startOver, useKeys, usePhone, useRoute } from "@tyro/ui"
import { HOME, MEMBER, PROJECT, actions, closeLens, lensOf, usePlan } from "./state/index.js"
import { useAsk } from "./state/ask.jsx"
import { useInsights } from "./state/insights.jsx"
import { tourOf } from "./state/tour.jsx"

const PAGES = { tezgah: lazy(() => import("./pages/Loom.jsx")), projeler: lazy(() => import("./pages/Projects.jsx")), ekip: lazy(() => import("./pages/Team.jsx")), taslar: lazy(() => import("./pages/Milestones.jsx")), sunum: lazy(() => import("./pages/Deck.jsx")) }
const LENS = { proje: lazy(() => import("./lens/Project.jsx")), kisi: lazy(() => import("./lens/Person.jsx")) }
/** Kaymayan, tam boy sayfalar */
const FIT = new Set(["tezgah", "sunum"])
const MENU = [
  { id: "excel", label: "Excel indir", icon: Download04Icon, run: actions.excel },
  { id: "sifirla", label: "Baştan başla", icon: RefreshIcon, run: () => startOver("project", actions.reset) },
]

export function App() {
  const route = useRoute(HOME), D = usePlan(), t = D.totals()
  const page = PAGES[route.page] ? route.page : HOME, lens = lensOf(route), Page = PAGES[page], Sheet = lens && LENS[lens.kind]
  const tyro = useInsights(), ask = useAsk(), phone = usePhone(), tour = useMemo(() => tourOf(page, D, phone), [page, D, phone])
  useKeys({ "mod+z": (e) => { if (e.shiftKey) actions.redo(); else actions.undo() } })
  const nav = [
    { id: "tezgah", label: "Tezgâh", icon: FlowConnectionIcon, bar: true, count: t.squeezed, lit: true },
    { id: "projeler", label: "Projeler", icon: FolderLibraryIcon, bar: true, count: t.active + t.waiting },
    { id: "ekip", label: "Ekip", icon: UserGroupIcon, bar: true, count: t.people },
    { id: "taslar", label: "Taşlar", icon: Flag02Icon, bar: true, group: "Zaman", count: t.atRisk, lit: true },
    { id: "sunum", label: "Sunum", icon: Presentation01Icon, group: "Zaman" },
  ]
  const label = nav.find((n) => n.id === page).label, name = lens && (lens.kind === "proje" ? PROJECT : MEMBER).get(lens.id).name
  const pick = page === "taslar" && D.stone(route.parts[1]) ? route.parts[1] : lens?.id ?? null
  return (
    <Shell app="project" me={ME} nav={nav} page={page} onGo={route.go} fit={FIT.has(page)} tyro={tyro} tour={tour} ask={ask} menu={MENU} crumbs={name ? [{ label, go: closeLens }, { label: name }] : [{ label }]}>
      <Suspense fallback={null}><Page pick={pick} at={Math.min(6, Math.max(1, Number(route.parts[1]) || 1))} /></Suspense>
      <Suspense fallback={null}>{Sheet && <Sheet id={lens.id} onClose={closeLens} />}</Suspense>
    </Shell>
  )
}
