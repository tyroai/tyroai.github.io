import { useCallback, useEffect, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon"
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon"
import { agentStates, expressions, renderMascot } from "@/components/brand/mascot/mascot.mjs"
import { mascotColorsForPalette } from "@/components/brand/mascot/mascotPalette"
import TyroMascot from "@/components/brand/mascot/TyroMascot"
import { useLocale } from "@/hooks/useLocale"
import { useMascotSettings, useOrbStyle } from "@/hooks/useOrbStyle"
import { usePalette } from "@/hooks/usePalette"
import { resetMascotSettings, writeMascotSettings, writeOrbStyle } from "@/lib/orbStyle"
import { CardHead, ProfileCard } from "../primitives"
import { cn } from "@/lib/utils"
import { ColorPanel, ExpressionPanel, MotionPanel } from "./StudioPanels"
import { DashboardPreview, LandingPreview } from "./StudioPlacements"


const CONTROL_TABS = ["colors", "expressions", "states"]

const VIEWS = ["studio", "landing", "dashboard"]

const FACE_COUNT = 12

const DEMO_SEQUENCE = [
  "greeting",
  "idle",
  "logging-in",
  "listening",
  "thinking",
  "searching",
  "planning",
  "working",
  "speaking",
  "success",
  "idle",
]
const DEMO_STEP_MS = 3400

export function MascotStudioCard() {
  const { t } = useLocale()
  const { palette: appPalette } = usePalette()
  const orbStyle = useOrbStyle()
  const saved = useMascotSettings()

  const [view, setView] = useState("studio")
  const [controlTab, setControlTab] = useState("states")
  const [state, setState] = useState("orbiting")
  const [paletteOverride, setPaletteOverride] = useState(null)
  const palette = paletteOverride ?? appPalette
  const [previewExpression, setPreviewExpression] = useState(saved.expression)
  const [colors, setColors] = useState(null)
  const [dark, setDark] = useState(false)
  const [motion, setMotion] = useState(true)
  const [demoStep, setDemoStep] = useState(-1)
  const [status, setStatus] = useState("")

  const timer = useRef(null)

  const stopDemo = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    setDemoStep(-1)
  }, [])

  useEffect(() => {
    const onHidden = () => {
      if (document.hidden) stopDemo()
    }
    document.addEventListener("visibilitychange", onHidden)
    return () => {
      document.removeEventListener("visibilitychange", onHidden)
      if (timer.current) clearTimeout(timer.current)
    }
  }, [stopDemo])

  function playDemo() {
    if (demoStep >= 0) {
      stopDemo()
      return
    }
    setMotion(true)
    let index = 0
    const step = () => {
      const key = DEMO_SEQUENCE[index]
      setState(key)
      const info = agentStates.find((entry) => entry[0] === key)
      if (info) setPreviewExpression(info[3])
      setDemoStep(index)
      index += 1
      if (index < DEMO_SEQUENCE.length) {
        timer.current = setTimeout(step, DEMO_STEP_MS)
      } else {
        stopDemo()
      }
    }
    step()
  }

  function selectState(next) {
    stopDemo()
    setState(next)
    const info = agentStates.find((entry) => entry[0] === next)
    if (info) setPreviewExpression(info[3])
    setStatus("")
  }

  function selectExpression(next) {
    stopDemo()
    setPreviewExpression(next)
    writeMascotSettings({ expression: next })
    setStatus("")
  }

  function selectPalette(id) {
    setPaletteOverride(id)
    setColors(null)
    setStatus("")
  }

  const effectiveColors = colors ?? mascotColorsForPalette(palette)

  const mascotProps = {
    state,
    expression: previewExpression,
    colors: effectiveColors,
    mesh: saved.mesh,
    meshIntensity: saved.meshIntensity,
    meshSpread: saved.meshSpread,
    glow: saved.glow,
    gloss: saved.gloss,
    speed: saved.speed,
    blink: saved.blink,
    followPointer: saved.follow,
    motion,
  }

  const stateInfo = agentStates.find((entry) => entry[0] === state) ?? agentStates[1]
  const expressionInfo =
    expressions.find((entry) => entry[0] === previewExpression) ?? expressions[0]
  const headline = state === "idle" ? expressionInfo[1] : stateInfo[1]

  function exportSvg() {
    const svg = renderMascot({ ...mascotProps, mesh: saved.mesh, id: "tyro-export" })
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }))
    const link = document.createElement("a")
    link.href = url
    const name = colors ? "custom" : palette
    link.download = `tyro-${saved.mesh ? "mesh-" : ""}${name}-${state}-${previewExpression}${motion ? "-animated" : ""}.svg`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatus(t("orbStudio.exportDone"))
  }

  return (
    <ProfileCard>
      <CardHead
        icon={SparklesIcon}
        title={t("orbStudio.title")}
        subtitle={t("orbStudio.subtitle")}
      />

      <div className="space-y-4 px-5 pb-5">
        {
}
        {orbStyle !== "mascot" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand/30 bg-brand/[0.06] px-3 py-2.5">
            <p className="text-[0.75rem] leading-relaxed text-foreground/85">
              {t("orbStudio.notSelected")}
            </p>
            <button
              type="button"
              onClick={() => writeOrbStyle("mascot")}
              className="shrink-0 rounded-lg border border-brand/40 bg-card px-2.5 py-1.5 text-[0.75rem] font-medium text-foreground transition hover:bg-brand-soft/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 [min-height:max(1.75rem,28px)] [@media(pointer:coarse)]:min-h-9"
            >
              {t("orbStudio.selectMascot")}
            </button>
          </div>
        )}

        <Switcher
          items={VIEWS}
          value={view}
          onChange={setView}
          label={t("orbStudio.viewGroup")}
          render={(id) => t(`orbStudio.view.${id}`)}
        />

        {view === "studio" ? (
          <div className="grid gap-4 overflow-hidden rounded-2xl border border-border @[760px]/profile:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] @[760px]/profile:gap-0">
            { }
            <div
              className={cn(
                "relative flex flex-col items-center justify-center gap-2 px-4 py-6 transition-colors",
                dark
                  ? "bg-[radial-gradient(ellipse_at_50%_44%,#122c40_0%,#09131f_65%)] text-white"
                  : "bg-[radial-gradient(ellipse_at_50%_44%,var(--plane-0)_0%,var(--background)_60%)]",
              )}
            >
              <span
                className={cn(
                  "self-start text-[0.6875rem] tracking-[0.16em]",
                  dark ? "text-white/55" : "text-muted-foreground",
                )}
              >
                TYRO / LIQUID GLASS
              </span>

              {
}
              <TyroMascot {...mascotProps} decorative size={180} className="my-1" />

              {
}
              <div lang="tr" className="text-center" aria-live="polite">
                <p className="text-[1.0625rem] font-semibold tracking-tight">{headline}</p>
                <p
                  className={cn(
                    "mx-auto mt-1 max-w-[19rem] text-[0.8125rem] leading-relaxed",
                    dark ? "text-white/65" : "text-muted-foreground",
                  )}
                >
                  {stateInfo[2]}
                </p>
              </div>

              <p
                className={cn(
                  "mt-2 text-[0.6875rem] tracking-[0.08em]",
                  dark ? "text-white/70" : "text-muted-foreground",
                )}
              >
                {colors ? t("orbStudio.customGradient") : t(`palette.${paletteKey(palette)}`, palette)}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                {
}
                <StageButton dark={dark} active={!motion} onClick={() => setMotion((v) => !v)}>
                  {motion ? t("orbStudio.pause") : t("orbStudio.play")}
                </StageButton>
                <StageButton dark={dark} active={dark} onClick={() => setDark((v) => !v)}>
                  {dark ? t("orbStudio.lightStage") : t("orbStudio.darkStage")}
                </StageButton>
                <StageButton
                  dark={dark}
                  pressed={saved.mesh}
                  onClick={() => writeMascotSettings({ mesh: !saved.mesh })}
                >
                  {t("orbStudio.mesh")}
                </StageButton>
              </div>
            </div>

            { }
            <aside className="flex flex-col gap-4 border-t border-border bg-card px-4 py-5 @[760px]/profile:border-l @[760px]/profile:border-t-0">
              <Switcher
                items={CONTROL_TABS}
                value={controlTab}
                onChange={setControlTab}
                label={t("orbStudio.controlGroup")}
                render={(id) => t(`orbStudio.tab.${id}`)}
              />

              {controlTab === "colors" && (
                <ColorPanel
                  t={t}
                  palette={palette}
                  colors={colors}
                  effectiveColors={effectiveColors}
                  onPalette={selectPalette}
                  onColors={setColors}
                  gloss={saved.gloss}
                  glow={saved.glow}
                  mesh={saved.mesh}
                  meshIntensity={saved.meshIntensity}
                  meshSpread={saved.meshSpread}
                  onSetting={writeMascotSettings}
                />
              )}
              {controlTab === "expressions" && (
                <ExpressionPanel
                  t={t}
                  count={FACE_COUNT}
                  expression={previewExpression}
                  onExpression={selectExpression}
                  blink={saved.blink}
                  follow={saved.follow}
                  onSetting={writeMascotSettings}
                />
              )}
              {controlTab === "states" && (
                <MotionPanel
                  t={t}
                  state={state}
                  onState={selectState}
                  speed={saved.speed}
                  onSetting={writeMascotSettings}
                  demoStep={demoStep}
                  demoLength={DEMO_SEQUENCE.length}
                  onDemo={playDemo}
                />
              )}

              <div className="mt-auto space-y-2 pt-2">
                <button
                  type="button"
                  onClick={exportSvg}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-foreground px-3 py-3 text-[0.8125rem] font-medium text-background transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                >
                  <HugeiconsIcon icon={Download04Icon} className="size-4" strokeWidth={1.8} />
                  {motion ? t("orbStudio.exportAnimated") : t("orbStudio.exportStatic")}
                </button>
                <p className="text-center text-[0.6875rem] leading-relaxed text-muted-foreground">
                  {t("orbStudio.exportNote")}
                </p>
                {
}
                <p className="text-center text-[0.6875rem] text-foreground/85" role="status">
                  {status}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    resetMascotSettings()
                    setStatus(t("orbStudio.resetDone"))
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-[0.75rem] text-muted-foreground transition hover:bg-foreground/[0.03] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 [min-height:max(1.75rem,28px)] [@media(pointer:coarse)]:min-h-9"
                >
                  <HugeiconsIcon icon={RefreshIcon} className="size-3.5" strokeWidth={1.8} />
                  {t("orbStudio.reset")}
                </button>
              </div>
            </aside>
          </div>
        ) : view === "landing" ? (
          <LandingPreview t={t} mascotProps={mascotProps} />
        ) : (
          <DashboardPreview t={t} mascotProps={mascotProps} />
        )}

        {
}
        <p className="rounded-lg bg-foreground/[0.04] px-3 py-2.5 text-[0.6875rem] leading-relaxed text-muted-foreground">
          {t("orbStudio.scopeNote")}
        </p>
      </div>
    </ProfileCard>
  )
}

function paletteKey(id) {
  return id.replace(/-([a-z0-9])/g, (_, ch) => ch.toUpperCase())
}

function Switcher({ items, value, onChange, label, render }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex gap-1 rounded-xl bg-muted/60 p-1 dark:bg-white/[0.04]"
    >
      {items.map((id) => {
        const selected = id === value
        return (
          <button
            key={id}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(id)}
            className={cn(
              "min-w-0 flex-1 truncate rounded-lg px-2 py-2 text-[0.75rem] font-medium transition",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
              "[min-height:max(1.75rem,28px)] [@media(pointer:coarse)]:min-h-9",
              selected
                ? "bg-background text-foreground shadow-sm dark:bg-neutral-800 dark:text-white"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {render(id)}
          </button>
        )
      })}
    </div>
  )
}

function StageButton({ dark, pressed, active, onClick, children }) {
  const on = pressed ?? active
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "rounded-lg border px-3 py-2 text-[0.75rem] transition",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
        "[min-height:max(1.75rem,28px)] [@media(pointer:coarse)]:min-h-9",
        dark
          ? on
            ? "border-brand-to/60 bg-white/15 text-white"
            : "border-white/25 text-white/80 hover:bg-white/10"
          : on
            ? "border-brand/50 bg-brand-soft/40 font-medium text-foreground dark:bg-brand/15"
            : "border-border text-foreground/80 hover:bg-foreground/[0.03]",
      )}
    >
      {children}
    </button>
  )
}
