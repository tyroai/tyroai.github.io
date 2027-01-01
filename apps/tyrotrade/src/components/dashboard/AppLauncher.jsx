import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion, useMotionValue, useSpring, useTransform } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import { InlineLoader } from "generative-loaders"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import Logout03Icon from "@hugeicons/core-free-icons/Logout03Icon"
import Refresh01Icon from "@hugeicons/core-free-icons/Refresh01Icon"
import { useLocale } from "@/hooks/useLocale"
import { useConfig } from "@/hooks/useConfig"
import { useIsMobile } from "@/hooks/use-mobile"
import { useMe } from "@/hooks/useMe"
import { cn, safeExternalUrl } from "@/lib/utils"
import { IconOrLogo } from "@/components/common/IconOrLogo"
import { useAccess } from "@/hooks/useAccess"
import { canOpenRoute } from "@/access"
import { BrandOrb } from "@/components/brand/BrandOrb"
import { useSignOut } from "@/hooks/useSignOut"
import { DV_SESSION_EXPIRED } from "@/lib/dataverse"

function greetingKey(hour) {
  if (hour >= 5 && hour < 12) return "chat.greeting.morning"
  if (hour >= 12 && hour < 18) return "chat.greeting.afternoon"
  if (hour >= 18 && hour < 22) return "chat.greeting.evening"
  return "chat.greeting.night"
}

const EASE_OUT = [0.23, 1, 0.32, 1]
let heroPlayed = false

const wordVariants = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.22, ease: EASE_OUT } },
}

const lineVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.03 } },
}

function useFirstVisit() {
  const [first] = useState(() => !heroPlayed)
  useEffect(() => {
    heroPlayed = true
  }, [])
  return first
}

const OPERATION_PAGES = [
  { id: "em-overview", path: "/em-overview", labelKey: "nav.emOverview", iconName: "ChartLineData01Icon", descKey: "launcher.pages.emOverview" },
  { id: "vessels", path: "/vessels", labelKey: "nav.vessels", iconName: "CompassIcon", descKey: "launcher.pages.vessels" },
  { id: "fixed-costs", path: "/fixed-costs", labelKey: "nav.fixedCosts", iconName: "Coins02Icon", descKey: "launcher.pages.fixedCosts" },
  { id: "data", path: "/data", labelKey: "nav.data", iconName: "ClipboardIcon", descKey: "launcher.pages.data" },
]

function HeroSection({ onNewChat, onGoToWork }) {
  const { t } = useLocale()
  const isMobile = useIsMobile()
  const me = useMe()
  const greetHour = new Date().getHours()
  const firstName = (me.name || "").split(" ")[0]
  const greetingText = t(greetingKey(greetHour))
  const greetingWords = greetingText.split(" ")
  const first = useFirstVisit()

  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)
  const springConfig = { stiffness: 70, damping: 18, mass: 0.6 }
  const orbX = useSpring(useTransform(mouseX, [-1, 1], [-12, 12]), springConfig)
  const orbY = useSpring(useTransform(mouseY, [-1, 1], [-10, 10]), springConfig)

  useEffect(() => {
    if (isMobile) return
    function handle(e) {
      const x = (e.clientX / window.innerWidth - 0.5) * 2
      const y = (e.clientY / window.innerHeight - 0.5) * 2
      mouseX.set(x)
      mouseY.set(y)
    }
    window.addEventListener("mousemove", handle, { passive: true })
    return () => window.removeEventListener("mousemove", handle)
  }, [isMobile, mouseX, mouseY])

  return (
    <section className="relative">
      {
}
      <div className="grid grid-cols-1 items-center gap-4 pt-8 pb-2 md:grid-cols-[1.4fr_1fr] md:gap-10 md:pt-8 md:pb-3 [@media(max-height:880px)]:md:pt-3 [@media(max-height:880px)]:md:pb-0 [@media(max-height:880px)]:md:gap-6 [@media(max-height:820px)]:md:pt-1">
        { }
        <div className="space-y-4 [@media(max-height:880px)]:space-y-2">
          <motion.h1
            initial={first ? "hidden" : false}
            animate="visible"
            variants={lineVariants}
            className="text-3xl font-semibold tracking-tight leading-[1.1] sm:text-4xl md:text-[2.75rem] [@media(max-height:880px)]:md:text-[2.125rem] [@media(max-height:820px)]:md:text-[1.875rem]"
          >
            {greetingWords.map((word, i) => (
              <motion.span key={`g-${i}`} variants={wordVariants} className="inline-block">
                {word}
                {i < greetingWords.length - 1 && " "}
              </motion.span>
            ))}
            <motion.span variants={wordVariants} className="inline-block">
              ,&nbsp;
            </motion.span>
            <motion.span
              variants={wordVariants}
              className="inline-block bg-gradient-to-r from-brand-from via-brand-via to-brand-to bg-clip-text text-transparent"
            >
              {firstName}
            </motion.span>
            <motion.span variants={wordVariants} className="inline-block">
              .
            </motion.span>
          </motion.h1>

          <motion.p
            initial={first ? { opacity: 0, y: 4 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: 0.08, ease: EASE_OUT }}
            className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg"
          >
            {t("dashboard.hero.subtitle")}
          </motion.p>

          <motion.div
            initial={first ? { opacity: 0, y: 4 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: 0.12, ease: EASE_OUT }}
            className="flex flex-wrap items-center gap-3 pt-1"
          >
            {
}
            <button
              type="button"
              onClick={onNewChat}
              className={cn(
                "group inline-flex items-center gap-2 rounded-full",
                "bg-gradient-to-r from-brand-from via-brand-via to-brand-to",
                "px-5 py-2.5 text-sm font-semibold text-white shadow-sm",
                "transition-shadow duration-200 hover:shadow-lg hover:brightness-110",
              )}
            >
              {
}
              <InlineLoader variant="fold" size={20} speed={0.75} />
              {t("dashboard.hero.tertiary")}
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                className="size-4 transition-transform group-hover:translate-x-0.5"
                strokeWidth={2}
              />
            </button>
            {
}
            {onGoToWork && (
              <button
                type="button"
                onClick={onGoToWork}
                className="min-h-11 px-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {t("dashboard.hero.cta")}
              </button>
            )}
          </motion.div>
        </div>

        { }
        <div className="order-first flex justify-center md:order-none md:justify-end">
          <motion.div
            initial={first ? { opacity: 0, scale: 0.96 } : false}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
            style={{ x: orbX, y: orbY }}
          >
            { }
            <button
              type="button"
              onClick={onNewChat}
              aria-label={t("nav.quickAction")}
              className="cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand-via/40"
              style={{ WebkitTapHighlightColor: "transparent" }}
            >
              <BrandOrb surface="dashboard" state="idle" size={isMobile ? 120 : 156} />
            </button>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

function LauncherCard({
  iconName,
  logo,
  title,
  subtitle,
  onClick,
  index = 0,
  accent = "brand",
}) {
  const accentClass =
    accent === "brand"
      ? "bg-gradient-to-br from-brand-from via-brand-via to-brand-to"
      : accent === "business"
        ? "bg-brand-deep"
        : accent === "pages"
          ? "bg-brand-soft text-brand-deep"
          : ""
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={heroPlayed ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: Math.min(index, 6) * 0.03, ease: EASE_OUT }}
      className={cn(
        "group relative flex h-full w-full flex-col items-start gap-3 rounded-2xl border border-border bg-card p-4 text-left",
        "transition-[border-color,box-shadow] duration-200",
        "hover:border-brand/40 hover:shadow-lg",
      )}
    >
      <div
        className={cn(
          "grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl text-white shadow-sm",
          accentClass,
        )}
      >
        <IconOrLogo iconName={iconName} logo={logo} className="size-5" />
      </div>
      <div className="flex w-full flex-col gap-0.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold leading-tight">{title}</h3>
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            className="size-4 shrink-0 text-muted-foreground/40 transition group-hover:translate-x-0.5 group-hover:text-brand"
          />
        </div>
        <p className="text-xs leading-snug text-muted-foreground line-clamp-2">{subtitle}</p>
      </div>
    </motion.button>
  )
}

function Section({ title, subtitle, children, first = false }) {
  return (
    <section className={cn("space-y-3 [@media(max-height:820px)]:space-y-2", !first && "pt-1 [@media(max-height:820px)]:pt-0")}>
      <div className="px-1">
        <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
      </div>
      {
}
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {children}
      </div>
    </section>
  )
}

function ConfigAlert({ error }) {
  const { t } = useLocale()
  const signOut = useSignOut()
  const expired = error.code === DV_SESSION_EXPIRED
  const kind = expired ? "expired" : "generic"
  return (
    <div
      role="status"
      className="col-span-full flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 px-3 py-3 text-[0.78125rem] leading-snug"
    >
      <HugeiconsIcon
        icon={Alert02Icon}
        aria-hidden="true"
        className="mt-px size-4 shrink-0 text-warning"
        strokeWidth={2}
      />
      <div className="flex min-w-0 flex-col gap-1.5">
        <span className="font-semibold text-foreground">{t(`launcher.agents.alert.${kind}.title`)}</span>
        {
}
        <span className="text-foreground/85">{t(`launcher.agents.alert.${kind}.body`)}</span>
        <button
          type="button"
          onClick={expired ? signOut : () => window.location.reload()}
          className="mt-0.5 inline-flex w-fit items-center gap-1.5 rounded-lg bg-foreground px-2.5 py-1.5 text-[0.75rem] font-medium text-background transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <HugeiconsIcon icon={expired ? Logout03Icon : Refresh01Icon} className="size-3.5" strokeWidth={2} />
          {t(`launcher.agents.alert.${kind}.action`)}
        </button>
        {
}
        {error.message && (
          <details className="mt-0.5">
            <summary className="w-fit cursor-pointer text-[0.6875rem] text-muted-foreground hover:text-foreground">
              {t("launcher.agents.alert.detail")}
            </summary>
            <p className="mt-1 break-words font-mono text-[0.6875rem] text-muted-foreground">{error.message}</p>
          </details>
        )}
      </div>
    </div>
  )
}

export function AppLauncher({ onOpenChat, onNewChat }) {
  const { t, locale } = useLocale()
  const { agents, businessApps, error: configError } = useConfig()
  const navigate = useNavigate()
  const access = useAccess()

  const visiblePages = OPERATION_PAGES.filter((page) => canOpenRoute(access, page.id))

  const agentSubtitle =
    locale === "tr" ? "Sohbet başlat ve sorularını sor" : "Start a chat and ask your questions"

  return (
    <div className="notch-gutter mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-4 overflow-y-auto px-3 pb-10 sm:gap-5 sm:px-4 sm:pb-12 lg:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <HeroSection
        onNewChat={onNewChat}
        onGoToWork={canOpenRoute(access, "em-overview") ? () => navigate("/em-overview") : undefined}
      />

      { }
      <div
        aria-hidden="true"
        className="h-px w-full bg-gradient-to-r from-transparent via-border to-transparent"
      />

      <div id="pages" className="flex flex-col gap-6 scroll-mt-20 [@media(max-height:820px)]:gap-3">
        {
}
        {agents.length > 0 && (
        <Section
          first
          title={t("launcher.agents.title")}
          subtitle={t("launcher.agents.subtitle")}
        >
          {
}
          {configError && <ConfigAlert error={configError} />}
          {agents.map((agent, i) => (
            <LauncherCard
              key={agent.id}
              iconName={agent.iconName}
              logo={agent.logo}
              title={agent.name}
              subtitle={agent.description || agentSubtitle}
              onClick={() => onOpenChat?.(agent.id)}
              index={i}
            />
          ))}
        </Section>
        )}

        {
}
        {
}
        {visiblePages.length > 0 && (
        <Section title={t("launcher.pages.title")} subtitle={t("launcher.pages.subtitle")}>
          {visiblePages.map((page, i) => (
            <LauncherCard
              key={page.id}
              iconName={page.iconName}
              title={t(page.labelKey)}
              subtitle={t(page.descKey)}
              onClick={() => navigate(page.path)}
              index={i}
              accent="pages"
            />
          ))}
        </Section>
        )}

        {businessApps.length > 0 && (
        <Section title={t("launcher.businessApps.title")} subtitle={t("launcher.businessApps.subtitle")}>
          {businessApps.map((app, i) => (
            <LauncherCard
              key={app.id}
              iconName={app.iconName}
              logo={app.logo}
              title={app.name}
              subtitle={app.description}
              onClick={() => {
                const safe = safeExternalUrl(app.url)
                if (safe !== "#") window.open(safe, "_blank", "noopener,noreferrer")
              }}
              index={i}
              accent="business"
            />
          ))}
        </Section>
        )}
      </div>
    </div>
  )
}
