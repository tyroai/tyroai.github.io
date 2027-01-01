import { cn } from "@/lib/utils"
import { TrayIcon } from "../trayParts"

export function HeaderStrip({ id, chip, face, large = false }) {
  return (
    <span aria-hidden="true" className={cn("hc-strip", large && "hc-strip-large")}>
      <span className="hc-strip-search" />
      <TrayIcon
        as="span"
        id={id}
        title=""
        chip={chip}
        face={face}
        className="pointer-events-none"
      />
      {large && <span className="hc-strip-avatar" />}
    </span>
  )
}
