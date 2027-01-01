import { lazy, Suspense, useEffect, useMemo, useState } from "react"
import Contact01Icon from "@hugeicons/core-free-icons/Contact01Icon"
import CreditCardIcon from "@hugeicons/core-free-icons/CreditCardIcon"
import DeskIcon from "@hugeicons/core-free-icons/DeskIcon"
import Image02Icon from "@hugeicons/core-free-icons/Image02Icon"
import Megaphone01Icon from "@hugeicons/core-free-icons/Megaphone01Icon"
import PaintBoardIcon from "@hugeicons/core-free-icons/PaintBoardIcon"
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon"
import SignatureIcon from "@hugeicons/core-free-icons/SignatureIcon"
import SmartPhone01Icon from "@hugeicons/core-free-icons/SmartPhone01Icon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"
import { company, ME } from "@tyro/world"
import { SetPicker, setMenu } from "@tyro/ui/SetPicker.jsx"
import { LightProvider, sayRedo, sayUndo, Shell, startOver, Tips, toast, Toasts, useKeys, usePhone, useRoute, useTheme } from "@tyro/ui"
import { campaign, campaigns, cardPath, counts, healthOf, identity, redoLast, resetAll, SEEDS, surface, undoLast, useSign } from "./state/index.js"
import { pal } from "./brand/index.js"
import { PARTS } from "./signatures/list.js"
import { useInsights } from "./state/insights.jsx"
import { useAsk } from "./state/ask.jsx"
import { tourOf } from "./state/tour.jsx"

const PAGES = {
  masa: lazy(() => import("./pages/Desk.jsx")), imza: lazy(() => import("./pages/Signature.jsx")), kartvizit: lazy(() => import("./pages/Card.jsx")), sosyal: lazy(() => import("./pages/Social.jsx")),
  ekip: lazy(() => import("./pages/Team.jsx")), kampanya: lazy(() => import("./pages/Campaign.jsx")), marka: lazy(() => import("./pages/Brand.jsx")),
}
const DigitalCard = lazy(() => import("./pages/DigitalCard.jsx"))
/** Merceğin kırıntıdaki adı */
const LEAF = {
  masa: (x) => (x === "surumler" ? "Sürümler" : null), imza: (x) => (({ yapistir: "Nasıl yapıştırılır", duzenle: "Düzenle" })[x] ?? PARTS[x]), kartvizit: (x) => ({ deste: "Basılı deste", indir: "İndir", telefon: "Dijital kart" })[x], sosyal: (x) => surface(x)?.label, ekip: (x) => (SEEDS.has(x) ? identity(x).name : null),
  kampanya: (x) => campaign(x)?.title, marka: (x) => (/^TY/.test(x) ? company(x).short : null),
}
const reset = () => startOver("sign", resetAll)

function Studio({ route }) {
  const s = useSign(), { parts, query, go } = route, page = PAGES[route.page] ? route.page : "masa", Page = PAGES[page]
  const c = counts(), sick = healthOf(identity(ME.id)).filter((x) => !x.ok).length, live = campaigns().filter((x) => x.phase === "live").length
  const tyro = useInsights(), ask = useAsk(go), phone = usePhone(), tour = useMemo(() => tourOf(page, phone), [page, phone, s]) // eslint-disable-line
  useKeys({ "mod+z": (e) => { if (e.target.closest?.("input, textarea, [contenteditable=true]")) return false; if (e.shiftKey) sayRedo(redoLast()); else sayUndo(undoLast()); return undefined } })
  const nav = [
    { id: "masa", label: "Masa", icon: DeskIcon, bar: true },
    { id: "imza", label: "İmza", icon: SignatureIcon, count: sick, lit: true, bar: true },
    { id: "kartvizit", label: "Kartvizit", icon: CreditCardIcon, bar: true },
    { id: "sosyal", label: "Sosyal", icon: Image02Icon },
    { id: "ekip", label: "Ekip", icon: UserGroupIcon, group: "Ekip", count: c.eski + c.eksik, lit: true, bar: true },
    { id: "kampanya", label: "Kampanya", icon: Megaphone01Icon, group: "Ekip", count: live },
    { id: "marka", label: "Marka", icon: PaintBoardIcon, group: "Ekip" },
  ]
  const menu = useMemo(() => [
    { id: "kartim", label: "Dijital kartım", icon: SmartPhone01Icon, run: () => go(cardPath(ME.id)) }, { id: "kimligim", label: "Kimliğim", icon: Contact01Icon, run: () => go(`ekip/${ME.id}`) }, { id: "sifirla", label: "Baştan başla", icon: RefreshIcon, run: reset }, ...(phone ? ["-", ...setMenu()] : []),
  ], [go, phone])
  const leaf = parts[1] && LEAF[page]?.(parts[1]), name = nav.find((n) => n.id === page).label
  const me = identity(ME.id)
  return (
    <Shell app="sign" me={{ ...ME, name: me.name || ME.name, role: me.role, photo: me.photo }} nav={nav} page={page} onGo={go} crumbs={leaf ? [{ label: name, go: () => go(page) }, { label: leaf }] : undefined} tyro={tyro} tour={tour} ask={ask} menu={menu} actions={<SetPicker />}>
      <Suspense fallback={<Dusk me={me} page={page} />}><Page parts={parts} query={query} go={go} /></Suspense>
    </Shell>
  )
}
/** Yatay yüzeyde çalışan sayfalar; Sosyal duvarda, Ekip ve Kampanya düz kâğıtta */
const DESK = new Set(["masa", "imza", "kartvizit", "marka"])
/** Sayfa gelene kadar aynı zemin bekler, beyaz boşluk görünmez */
function Dusk({ me, page }) {
  const [theme] = useTheme(), p = pal(me.palette, theme === "dark")
  return <div className={`sg-wait ${DESK.has(page) ? "sg-desk" : page === "sosyal" ? "sg-wall" : ""}`} style={{ "--ground": p.ground, "--tint": p.tint, "--deep": p.ink }} />
}
export function App() {
  const route = useRoute("masa")
  // Dijital kart kabuksuz açılır: karekodu okutan kişi uygulamayı değil kartı görür
  if (route.page === "kart") return <LightProvider><div className="ty" style={{ height: "100dvh", overflowY: "auto" }}><Suspense fallback={null}><DigitalCard parts={route.parts} query={route.query} go={route.go} /></Suspense></div><Toasts /><Tips /></LightProvider>
  return <Studio route={route} />
}
