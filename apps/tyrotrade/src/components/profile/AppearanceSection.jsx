import { HugeiconsIcon } from "@hugeicons/react"
import Moon02Icon from "@hugeicons/core-free-icons/Moon02Icon"
import Sun03Icon from "@hugeicons/core-free-icons/Sun03Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { LOCALES } from "@/providers/LocaleProvider"
import { useLocale } from "@/hooks/useLocale"
import { usePalette } from "@/hooks/usePalette"
import { useTheme } from "@/hooks/useTheme"
import { cn } from "@/lib/utils"
import { canOpenRoute } from "@/access"
import { useAccess } from "@/hooks/useAccess"
import { useTradeDesign } from "@/hooks/useTradeDesign"
import { ENERGY_OVERVIEW_ENABLED } from "@/nonagro/routes"
import { EdgeNotchDesignPicker } from "./EdgeNotchDesignPicker"
import { EnergyOverviewPicker } from "./EnergyOverviewPicker"
import { OrbStylePicker } from "./OrbStylePicker"
import { TradeDesignPicker } from "./TradeDesignPicker"
import { Swatches } from "./PaletteSwatches"
import { GROUP_LABEL, Group, Row } from "./rows"
import { swatchStyle } from "./swatchStyle"
import { useRadioRoving } from "./useRadioRoving"

/** Seçmeli bölüm (orb, çentik): kendi kartları var, gövde zemini istemez. */
function PickerBlock({ label, footer, children }) {
  const { locale } = useLocale()
  return (
    <section className="space-y-2">
      <h3 lang={locale} className={cn(GROUP_LABEL, "px-4")}>
        {label}
      </h3>
      {children}
      {footer ? (
        <p className="px-4 text-xs leading-relaxed text-muted-foreground">{footer}</p>
      ) : null}
    </section>
  )
}

/** Açık/koyu: iki seçenekli bölmeli düğme (tyro'nun mod anahtarının görünüşü). */
function ModeSwitch({ value, onChange, label, options }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-full bg-foreground/[0.06] p-0.5">
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => !on && onChange(o.value)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40 pointer-coarse:h-11",
              on
                ? "bg-card text-foreground shadow-sm ring-1 ring-foreground/[0.06] dark:bg-foreground/20 dark:shadow-none"
                : "text-foreground/70 hover:text-foreground dark:text-foreground/50 dark:hover:text-foreground",
            )}
          >
            <HugeiconsIcon icon={o.icon} className="size-4 shrink-0" strokeWidth={1.9} />
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/**
 * Görünüm — dil, mod, tema, orb, çentik. Avatar menüsündeki düğmelerle aynı sağlayıcılara yazar
 * (ikinci durum yok); seçim anında uygulanır, "Kaydet" yok: sonuç ekranın kendisi. Dil en üstte,
 * çünkü altındaki her etiket o dilde yeniden okunur.
 */
export function AppearanceSection({ onOpenSection }) {
  const { t, locale, setLocale } = useLocale()
  const { theme, setTheme } = useTheme()
  const { palette, setPalette, palettes } = usePalette()
  const access = useAccess()
  const tradeDesign = useTradeDesign()
  const current = palettes.find((p) => p.id === palette)
  const solid = palettes.filter((p) => p.group === "solid")
  const gradient = palettes.filter((p) => p.group !== "solid")
  const radio = useRadioRoving(
    [...solid, ...gradient].map((p) => p.id),
    palette,
    setPalette,
  )

  return (
    <div className="space-y-8">
      <Group label={t("header.language")} footer={t("profile.prefs.languageHint")}>
        {LOCALES.map((code) => {
          const selected = locale === code
          return (
            <button
              key={code}
              type="button"
              aria-pressed={selected}
              onClick={() => setLocale(code)}
              className={cn(
                "flex min-h-12 w-full items-center gap-3 px-4 py-3 text-start outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60 pointer-coarse:min-h-14",
                selected ? "bg-brand/[0.07]" : "hover:bg-foreground/[0.03]",
              )}
            >
              <span lang={code} className={cn("flex-1 text-sm", selected && "font-semibold")}>
                {t(`locale.${code}`)}
              </span>
              {selected ? (
                <HugeiconsIcon icon={Tick02Icon} className="size-4 text-brand-ink" strokeWidth={2.2} />
              ) : null}
            </button>
          )
        })}
      </Group>

      <Group footer={t("profile.prefs.themeHint")}>
        <Row label={t("profile.prefs.theme")}>
          <ModeSwitch
            label={t("profile.prefs.theme")}
            value={theme}
            onChange={setTheme}
            options={[
              { value: "light", label: t("profile.prefs.light"), icon: Sun03Icon },
              { value: "dark", label: t("profile.prefs.dark"), icon: Moon02Icon },
            ]}
          />
        </Row>
      </Group>

      <Group label={t("palette.title")} footer={t("profile.prefs.paletteHint")}>
        {current ? (
          <div aria-live="polite" className="flex items-center gap-4 px-4 py-4">
            <span
              aria-hidden="true"
              style={swatchStyle(current)}
              className="h-12 w-20 shrink-0 rounded-2xl shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)]"
            />
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-muted-foreground">{t("palette.selected")}</span>
              <span className="block truncate text-base font-semibold text-foreground">
                {t(current.labelKey, current.id)}
              </span>
            </span>
          </div>
        ) : null}
        <div role="radiogroup" aria-label={t("palette.title")} className="space-y-4 px-4 py-4">
          <Swatches
            label={t("palette.group.solid")}
            items={solid}
            palette={palette}
            setPalette={setPalette}
            t={t}
            radio={radio}
            offset={0}
          />
          <Swatches
            label={t("palette.group.gradient")}
            items={gradient}
            palette={palette}
            setPalette={setPalette}
            t={t}
            radio={radio}
            offset={solid.length}
          />
        </div>
      </Group>

      {/* Yalnız dört Trade ekranından birini açabilen görür. */}
      {["em-overview", "vessels", "fixed-costs", "data"].some((id) => canOpenRoute(access, id)) ? <TradeDesignPicker /> : null}

      <PickerBlock label={t("profile.prefs.orbStyle")} footer={t("profile.prefs.orbStyleHint")}>
        <OrbStylePicker />
      </PickerBlock>

      <PickerBlock
        label={t("profile.prefs.notchDesign")}
        footer={t("profile.prefs.notchDesignHint")}
      >
        <EdgeNotchDesignPicker />
      </PickerBlock>

      {/* Yalnız Overview'u (tyroEnergy ya da yeni tasarımlı E.M Bakış) açabilen görür: açamadığı sayfanın yerleşimi gürültü. */}
      {(ENERGY_OVERVIEW_ENABLED && canOpenRoute(access, "nonagro-overview")) ||
      (tradeDesign === "new" && canOpenRoute(access, "em-overview")) ? (
        <EnergyOverviewPicker />
      ) : null}

      <p className="px-4 text-xs leading-relaxed text-muted-foreground">
        {t("profile.prefs.browserOnly")}{" "}
        <button
          type="button"
          onClick={() => onOpenSection?.("storage")}
          className="relative font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:underline pointer-coarse:after:absolute pointer-coarse:after:-inset-3"
        >
          {t("profile.prefs.browserOnlyLink")}
        </button>
      </p>
    </div>
  )
}
