/**
 * lucide-react → Hugeicons bridge.
 *
 * The ported freight pages were written against lucide; tyroTrade's icon
 * language is Hugeicons (see components.json `iconLibrary`). Rather than
 * shipping a second icon runtime or hand-editing ~200 JSX call sites, every
 * lucide glyph the port uses is re-exported here under its ORIGINAL lucide
 * name, drawn with the closest Hugeicons equivalent. The port's imports were
 * rewritten to `@/freight/icons`, so this file is the single place where the
 * icon mapping can be reviewed or corrected.
 *
 * Sizing: lucide takes `size` as a prop and defaults to 24; Hugeicons emits
 * width/height SVG presentation attributes, which CSS always overrides — so
 * the call sites' `className="size-4"` keeps working unchanged. `size` is
 * still honoured for the few places that pass it numerically.
 */
import { HugeiconsIcon } from "@hugeicons/react"
import AnchorIcon from "@hugeicons/core-free-icons/AnchorIcon"
import ArrowDataTransferHorizontalIcon from "@hugeicons/core-free-icons/ArrowDataTransferHorizontalIcon"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import ArrowUp01Icon from "@hugeicons/core-free-icons/ArrowUp01Icon"
import ArrowUpDownIcon from "@hugeicons/core-free-icons/ArrowUpDownIcon"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import Building02Icon from "@hugeicons/core-free-icons/Building02Icon"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import CalendarCheckIn01Icon from "@hugeicons/core-free-icons/CalendarCheckIn01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon"
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon"
import Compass01Icon from "@hugeicons/core-free-icons/Compass01Icon"
import Dollar01Icon from "@hugeicons/core-free-icons/Dollar01Icon"
import Download01Icon from "@hugeicons/core-free-icons/Download01Icon"
import EuroIcon from "@hugeicons/core-free-icons/EuroIcon"
import FerryBoatIcon from "@hugeicons/core-free-icons/FerryBoatIcon"
import File01Icon from "@hugeicons/core-free-icons/File01Icon"
import GlobalIcon from "@hugeicons/core-free-icons/GlobalIcon"
import HourglassIcon from "@hugeicons/core-free-icons/HourglassIcon"
import Layers01Icon from "@hugeicons/core-free-icons/Layers01Icon"
import Leaf01Icon from "@hugeicons/core-free-icons/Leaf01Icon"
import Loading03Icon from "@hugeicons/core-free-icons/Loading03Icon"
import MapPinIcon from "@hugeicons/core-free-icons/MapPinIcon"
import MapsOffIcon from "@hugeicons/core-free-icons/MapsOffIcon"
import MinusSignIcon from "@hugeicons/core-free-icons/MinusSignIcon"
import PlusSignIcon from "@hugeicons/core-free-icons/PlusSignIcon"
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon"
import Route01Icon from "@hugeicons/core-free-icons/Route01Icon"
import Target01Icon from "@hugeicons/core-free-icons/Target01Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import TradeDownIcon from "@hugeicons/core-free-icons/TradeDownIcon"
import TradeUpIcon from "@hugeicons/core-free-icons/TradeUpIcon"
import TruckIcon from "@hugeicons/core-free-icons/TruckIcon"
import Upload01Icon from "@hugeicons/core-free-icons/Upload01Icon"
import UserCircleIcon from "@hugeicons/core-free-icons/UserCircleIcon"
import Wallet01Icon from "@hugeicons/core-free-icons/Wallet01Icon"
import WheatIcon from "@hugeicons/core-free-icons/WheatIcon"

type IconProps = {
  className?: string
  size?: number | string
  strokeWidth?: number
  color?: string
  [key: string]: unknown
}

function make(icon: unknown) {
  return function Icon({ className, size, strokeWidth, color, ...rest }: IconProps) {
    return (
      <HugeiconsIcon
        icon={icon as never}
        className={className}
        {...(size != null ? { size: Number(size) } : {})}
        {...(strokeWidth != null ? { strokeWidth } : {})}
        {...(color != null ? { color } : {})}
        {...rest}
      />
    )
  }
}

// Directional
export const ArrowRight = make(ArrowRight01Icon)
export const ArrowUp = make(ArrowUp01Icon)
export const ArrowUpRight = make(ArrowUpRight01Icon)
export const ArrowLeftRight = make(ArrowDataTransferHorizontalIcon)
export const ChevronRight = make(ArrowRight01Icon)
export const ChevronLeft = make(ArrowLeft01Icon)
export const ChevronDown = make(ArrowDown01Icon)
export const ChevronUp = make(ArrowUp01Icon)
export const ChevronsUpDown = make(ArrowUpDownIcon)

// Actions / state
export const Check = make(Tick02Icon)
export const X = make(Cancel01Icon)
export const RefreshCw = make(RefreshIcon)
export const Loader2 = make(Loading03Icon)

// Domain
// A merchant vessel — hull and superstructure. ShipmentTracking, which
// this used to point at, is a parcel with a location pin: right for a
// courier, wrong for the badge that marks where a ship is.
export const Ship = make(FerryBoatIcon)
export const Route = make(Route01Icon)
export const Layers = make(Layers01Icon)
export const Wheat = make(WheatIcon)
export const Wallet = make(Wallet01Icon)
export const DollarSign = make(Dollar01Icon)
export const Euro = make(EuroIcon)
export const TrendingUp = make(TradeUpIcon)
export const TrendingDown = make(TradeDownIcon)

// Map / voyage
export const Anchor = make(AnchorIcon)
export const MapPin = make(MapPinIcon)
export const MapPinOff = make(MapsOffIcon)
export const Compass = make(Compass01Icon)
export const Crosshair = make(Target01Icon)
export const Plus = make(PlusSignIcon)
export const Minus = make(MinusSignIcon)
export const Globe2 = make(GlobalIcon)
export const Truck = make(TruckIcon)
export const ArrowDownToLine = make(Download01Icon)
export const ArrowUpFromLine = make(Upload01Icon)

// Time / milestones
export const Clock = make(Clock01Icon)
export const Calendar = make(Calendar03Icon)
export const CalendarClock = make(CalendarCheckIn01Icon)
export const Hourglass = make(HourglassIcon)
export const CircleCheck = make(CheckmarkCircle02Icon)

// Misc
export const FileText = make(File01Icon)
export const Leaf = make(Leaf01Icon)
export const Building2 = make(Building02Icon)
export const User = make(UserCircleIcon)

/** lucide's component type, used by ported code for icon-valued props. */
export type LucideIcon = ReturnType<typeof make>
