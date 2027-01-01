import { HugeiconsIcon } from "@hugeicons/react"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import {
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu"
import { palettes } from "@/data/palettes"
import { useLocale } from "@/hooks/useLocale"
import { usePalette } from "@/hooks/usePalette"
import { cn } from "@/lib/utils"
import { lookSwatch, paletteSwatch } from "./lookSwatch"
import { baseLook, lookPalette, withBase, withPalette } from "./paletteTokens"
import "./lookMenu.css"

const keepOpen = (e) => e.preventDefault()

export function LookChoices({ looks, look, onLook }) {
  const { t } = useLocale()
  const { palette } = usePalette()
  const base = baseLook(look)
  const own = lookPalette(look)
  const pickColor = (id) => id !== own && onLook(withPalette(look, id))
  return (
    <>
      <DropdownMenuLabel>{t("widgets.look.title")}</DropdownMenuLabel>
      <DropdownMenuRadioGroup
        value={base}
        onValueChange={(value) => value !== base && onLook(withBase(look, value))}
        className="lk-looks"
      >
        {looks.map((value) => {
          const swatch = lookSwatch(value, own, palette)
          return (
            <DropdownMenuRadioItem
              key={value}
              value={value}
              onSelect={keepOpen}
              className="lk-look"
            >
              <span
                aria-hidden="true"
                className={cn("lk-look-prev", swatch.className)}
                style={swatch.style}
              />
              <span className="lk-look-name">{t(`widgets.look.${value}`)}</span>
            </DropdownMenuRadioItem>
          )
        })}
      </DropdownMenuRadioGroup>
      <DropdownMenuLabel>{t("widgets.look.paletteTitle")}</DropdownMenuLabel>
      <div role="group" aria-label={t("widgets.look.paletteTitle")}>
        <div className="lk-colors">
          <Dot
            app
            selected={!own}
            label={t("widgets.look.appPalette")}
            onSelect={(e) => {
              keepOpen(e)
              pickColor(null)
            }}
          />
          {palettes.map((p) => (
            <Dot
              key={p.id}
              selected={own === p.id}
              label={t(p.labelKey)}
              style={paletteSwatch(p.id)}
              onSelect={(e) => {
                keepOpen(e)
                pickColor(p.id)
              }}
            />
          ))}
        </div>
        { }
        <p className="lk-app-note" aria-hidden="true">
          {own
            ? t(palettes.find((p) => p.id === own)?.labelKey ?? "widgets.look.appPalette")
            : t("widgets.look.appPalette")}
        </p>
      </div>
    </>
  )
}

function Dot({ selected, label, style, onSelect, app = false }) {
  return (
    <DropdownMenuItem
      role="menuitemradio"
      aria-checked={selected}
      aria-label={label}
      title={label}
      textValue={label}
      onSelect={onSelect}
      style={style}
      data-app={app ? "" : undefined}
      className="lk-dot"
    >
      {selected && <HugeiconsIcon icon={Tick02Icon} strokeWidth={3} aria-hidden="true" />}
    </DropdownMenuItem>
  )
}
