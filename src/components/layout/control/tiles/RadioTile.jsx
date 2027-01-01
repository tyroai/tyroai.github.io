import { lazy, Suspense } from "react"
import { TRAY_TILE } from "../../headerWidgets/trayIcon"
import { useControlLook } from "../controlStore"
import { preloadPanel } from "../panelPreload"
import { TileShell } from "./TileShell"

const DiscTile = lazy(TRAY_TILE.radio)
TRAY_TILE.radio().catch(() => {})

export function RadioTile({ onOpen, ...shell }) {
  const still = useControlLook() === "glass"
  return (
    <TileShell id="radio" {...shell}>
      <Suspense fallback={<span aria-hidden="true" className="cc-disc-skel" />}>
        <DiscTile
          onOpen={() => onOpen("radio")}
          onIntent={() => preloadPanel("radio")}
          still={still}
        />
      </Suspense>
    </TileShell>
  )
}
