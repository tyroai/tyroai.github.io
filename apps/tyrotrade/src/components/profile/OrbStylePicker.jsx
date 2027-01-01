import { lazy, Suspense } from "react"
import { PastelVoiceOrb } from "@/components/brand/PastelVoiceOrb"
import { useLocale } from "@/hooks/useLocale"
import { useMascotSettings, useOrbStyle } from "@/hooks/useOrbStyle"
import { usePalette } from "@/hooks/usePalette"
import { DEFAULT_ORB_STYLE, ORB_STYLES, writeOrbStyle } from "@/lib/orbStyle"
import { cn } from "@/lib/utils"

const MascotOrb = lazy(() => import("@/components/brand/mascot/MascotOrb"))

const PREVIEW_SIZE = 88
const FRAME_H = Math.round(PREVIEW_SIZE * 1.78)

export function OrbStylePicker() {
  const { t } = useLocale()
  const chosen = useOrbStyle()
  const settings = useMascotSettings()
  const { palette } = usePalette()

  return (
    <div
      role="radiogroup"
      aria-label={t("profile.prefs.orbStyle")}
      className="grid gap-3 @[520px]/profile:grid-cols-2"
    >
      {ORB_STYLES.map((id) => {
        const selected = id === chosen
        return (
          <div
            key={id}
            className={cn(
              "group/opt relative flex flex-col overflow-hidden rounded-xl border text-left transition",
              "focus-within:ring-2 focus-within:ring-brand/40",
              selected
                ? "border-brand/50 bg-brand-soft/30 shadow-sm"
                : "border-border bg-card hover:border-brand/30 hover:bg-foreground/[0.03]",
            )}
          >
            <div
              inert
              aria-hidden="true"
              style={{ height: FRAME_H }}
              className="pointer-events-none grid w-full place-items-center border-b border-border/60 bg-sidebar"
            >
              {id === "sphere" ? (
                <PastelVoiceOrb state="idle" size={PREVIEW_SIZE} />
              ) : (
                <Suspense fallback={<span style={{ height: FRAME_H }} />}>
                  <MascotOrb
                    state="idle"
                    expression={settings.expression}
                    paletteId={palette}
                    mesh={settings.mesh}
                    meshIntensity={settings.meshIntensity}
                    meshSpread={settings.meshSpread}
                    glow={settings.glow}
                    gloss={settings.gloss}
                    speed={settings.speed}
                    blink={settings.blink}
                    followPointer={false}
                    size={PREVIEW_SIZE}
                  />
                </Suspense>
              )}
            </div>
            <div className="flex items-center justify-between gap-2 px-3 py-2">
              <span
                className={cn(
                  "text-[0.8125rem]",
                  selected ? "font-semibold text-foreground" : "font-medium text-foreground/80",
                )}
              >
                {t(`profile.prefs.orbStyle.${id}`)}
              </span>
              {id === DEFAULT_ORB_STYLE && (
                <span className="rounded-full border border-border bg-muted/40 px-1.5 py-0.5 text-[0.625rem] font-medium text-muted-foreground">
                  {t("profile.prefs.whatsNewCardDefault")}
                </span>
              )}
            </div>

            {
}
            <button
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => writeOrbStyle(id)}
              className="absolute inset-0 rounded-xl focus-visible:outline-none"
            >
              <span className="sr-only">{t(`profile.prefs.orbStyle.${id}`)}</span>
            </button>
          </div>
        )
      })}
    </div>
  )
}
