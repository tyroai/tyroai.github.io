import "@/lib/i18n/insight"
import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useNavigate } from "react-router-dom"
import { useReducedMotion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import AiArtIcon from "@hugeicons/core-free-icons/AiArtIcon"
import AiChat02Icon from "@hugeicons/core-free-icons/AiChat02Icon"
import TaskDaily01Icon from "@hugeicons/core-free-icons/TaskDaily01Icon"
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon"
import CompassIcon from "@hugeicons/core-free-icons/CompassIcon"
import DashboardSquare01Icon from "@hugeicons/core-free-icons/DashboardSquare01Icon"
import LeftToRightListBulletIcon from "@hugeicons/core-free-icons/LeftToRightListBulletIcon"
import TextAlignLeftIcon from "@hugeicons/core-free-icons/TextAlignLeftIcon"
import UserAccountIcon from "@hugeicons/core-free-icons/UserAccountIcon"
import { BrandOrb } from "@/components/brand/BrandOrb"
import { useLocale } from "@/hooks/useLocale"
import { usePageAccess } from "@/hooks/usePageAccess"
import { newActions } from "../../welcome/newItems"
import { NavMenu } from "./NavMenu"
import "./nav.css"
import "./navMenu.css"

const HOLD_MS = 450
const PANEL_ICON = { ozet: TextAlignLeftIcon, akis: LeftToRightListBulletIcon }
// Kısayollar kenar çubuğunun simgeleriyle (aynı sayfa, aynı simge).
const PAGES = [
  { key: "feed", to: "/feed", label: "nav.feed", icon: AiArtIcon },
  { key: "plan", to: "/plan", label: "nav.plan", icon: TaskDaily01Icon },
  { key: "selfService", to: "/self-service", label: "nav.selfService", icon: UserAccountIcon },
]

function Tab({ id, icon, label, current, onClick, ...rest }) {
  return (
    <button
      type="button"
      className="kd-nav-b"
      data-nav={id}
      aria-current={current ? "page" : undefined}
      onClick={onClick}
      {...rest}
    >
      <HugeiconsIcon icon={icon} strokeWidth={current ? 2 : 1.8} aria-hidden="true" />
      <span>{label}</span>
    </button>
  )
}

/**
 * Telefonun alt gezinme çubuğu (Kadran düzeni): ekranın altında yüzen cam kapsül — Kadran · Özet/Akış
 * · TYRO · Kartlar · Gezin. Seçilinin arkasında beyaz başparmak kayar (280 ms); görünüm değişimi
 * yönlü. Özet ile Akış tek yerde: düğme son açılanı gösterir, açıkken basınca ötekine geçer (panelin
 * üstündeki sekmeler de geçirir). Ortadaki küre düğmeyi kaplar: dokununca karşılama çekmecesinin
 * "Yeni" menüsü (izin, masraf, avans, görev, toplantı) ve en üstte Sohbet; basılı tutunca sesli
 * yazdırma. En sağdaki pusula Keşfet · Takvim · Self Servis kısayollarını açar (kişinin açabildikleri).
 * Sayfanın kaydırıcısından bağımsız olsun diye gövdeye çizilir.
 */
export function KadranNav({ view, onView, onTalk, onNewChat }) {
  const { t } = useLocale()
  const reduce = useReducedMotion()
  const navigate = useNavigate()
  const access = usePageAccess()
  const uid = useId()
  const bar = useRef(null)
  const thumb = useRef(null)
  const placed = useRef(false)
  const hold = useRef(0)
  const held = useRef(false)
  const orbRef = useRef(null)
  const goRef = useRef(null)
  const [menu, setMenu] = useState(null)
  const [last, setLast] = useState("ozet")
  const panel = view === "ozet" || view === "akis"
  if (panel && view !== last) setLast(view)
  const shown = panel ? view : last

  useLayoutEffect(() => {
    const on = bar.current?.querySelector('[aria-current="page"]')
    const th = thumb.current
    if (!on || !th) return
    th.style.transition = placed.current && !reduce ? "" : "none"
    th.style.width = `${on.offsetWidth}px`
    th.style.transform = `translateX(${on.offsetLeft}px)`
    placed.current = true
  }, [view, reduce, t])

  const close = useCallback((refocus) => {
    setMenu((m) => {
      if (refocus) (m === "go" ? goRef : orbRef).current?.focus()
      return null
    })
  }, [])

  const newItems = useMemo(
    () => [
      {
        key: "chat",
        label: t("insight.welcome.ask"),
        icon: AiChat02Icon,
        tone: "tyro",
        run: () => onNewChat?.(),
      },
      ...newActions(access, t, navigate),
    ],
    [t, access, navigate, onNewChat],
  )
  const pages = useMemo(
    () =>
      PAGES.filter((p) => access[p.key]).map((p) => ({
        key: p.key,
        label: t(p.label),
        icon: p.icon,
        run: () => navigate(p.to),
      })),
    [t, access, navigate],
  )

  const down = () => {
    held.current = false
    hold.current = window.setTimeout(() => {
      held.current = true
      setMenu(null)
      onTalk()
    }, HOLD_MS)
  }
  const up = () => window.clearTimeout(hold.current)

  return createPortal(
    <nav className="kd-root kd-nav" aria-label={t("kadran.nav")}>
      <NavMenu
        id={`${uid}n`}
        open={menu === "new"}
        label={t("insight.welcome.new")}
        items={newItems}
        triggerRef={orbRef}
        onClose={close}
      />
      <NavMenu
        id={`${uid}g`}
        open={menu === "go"}
        label={t("kadran.navGo")}
        items={pages}
        align="end"
        triggerRef={goRef}
        onClose={close}
      />
      <div ref={bar} className="kd-nav-in">
        <span ref={thumb} className="kd-nav-thumb" aria-hidden="true" />
        <Tab
          id="kadran"
          icon={Clock01Icon}
          label={t("kadran.view.kadran")}
          current={view === "kadran"}
          onClick={() => onView("kadran")}
        />
        <Tab
          id="panel"
          icon={PANEL_ICON[shown]}
          label={t(`kadran.view.${shown}`)}
          current={panel}
          onClick={() => onView(panel ? (view === "ozet" ? "akis" : "ozet") : last)}
        />
        {/* Küre düğmenin İÇİNDE değil üstünde: görselin gizli başlığı düğmenin adına karışmasın. */}
        <span className="kd-nav-orb-wrap">
          <button
            ref={orbRef}
            type="button"
            className="kd-nav-orb kd-press"
            aria-label={t("kadran.navNew")}
            aria-haspopup="menu"
            aria-expanded={menu === "new"}
            aria-controls={menu === "new" ? `${uid}n` : undefined}
            onPointerDown={down}
            onPointerUp={up}
            onPointerLeave={up}
            onPointerCancel={up}
            onContextMenu={(e) => e.preventDefault()}
            onClick={() => {
              if (!held.current) setMenu((m) => (m === "new" ? null : "new"))
            }}
          />
          <span aria-hidden="true" inert className="kd-nav-orb-in">
            <BrandOrb surface="dashboard" state="idle" mascotState="idle" size={46} />
          </span>
        </span>
        <Tab
          id="kartlar"
          icon={DashboardSquare01Icon}
          label={t("kadran.view.kartlar")}
          current={view === "kartlar"}
          onClick={() => onView("kartlar")}
        />
        {pages.length > 0 && (
          <Tab
            id="go"
            ref={goRef}
            icon={CompassIcon}
            label={t("kadran.navGo")}
            aria-haspopup="menu"
            aria-expanded={menu === "go"}
            aria-controls={menu === "go" ? `${uid}g` : undefined}
            onClick={() => setMenu((m) => (m === "go" ? null : "go"))}
          />
        )}
      </div>
    </nav>,
    document.body,
  )
}
