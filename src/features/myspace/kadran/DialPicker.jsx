import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon"
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { BrandOrb } from "@/components/brand/BrandOrb"
import { useLocale } from "@/hooks/useLocale"
import { setDialPref } from "./lib/kadranPrefs"

const ICON = { saat: Clock01Icon, jarvis: SparklesIcon }
const DIAL_LIST = ["saat", "dijital", "jarvis", "insan"]

/** Dijital: yuvarlak köşeli ekranda üç çubuk (prototipin simgesi; Hugeicons'ta karşılığı yok). */
function DigitIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
      className="kd-dp-ic"
    >
      <rect x="3.5" y="6" width="17" height="12" rx="3.5" />
      <path d="M8.5 9.5v5M12 9.5v5M15.5 9.5v5" />
    </svg>
  )
}

/** Tyro: uygulamanın gerçek küresi (küçük, hareketsiz kutuda). */
function OrbIcon() {
  return (
    <span aria-hidden="true" inert className="kd-dp-orb">
      <BrandOrb surface="dashboard" state="idle" mascotState="idle" size={14} still />
    </span>
  )
}

const DialIcon = ({ id }) =>
  id === "insan" ? (
    <OrbIcon />
  ) : id === "dijital" ? (
    <DigitIcon />
  ) : (
    <HugeiconsIcon icon={ICON[id]} strokeWidth={1.8} aria-hidden="true" className="kd-dp-ic" />
  )

/**
 * Kadran seçici (kartın sol üstü): küçük cam kapsül — seçilinin simgesi, adı ve ince ok; listede
 * dördü simgeleriyle (Klasik · Dijital · Akıllı · Tyro). Seçim bu tarayıcıda saklanır.
 */
export function DialPicker({ value }) {
  const { t } = useLocale()
  const name = (id) => t(`kadran.dial.${id}`)
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="kd-dp kd-press"
          aria-label={t("kadran.dial.pick", { name: name(value) })}
        >
          <DialIcon id={value} />
          <span className="kd-dp-n">{name(value)}</span>
          <HugeiconsIcon
            icon={ArrowDown01Icon}
            strokeWidth={2}
            aria-hidden="true"
            className="kd-dp-chev"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="kd-dp-list w-44">
        <DropdownMenuRadioGroup value={value} onValueChange={(v) => setDialPref(v)}>
          {DIAL_LIST.map((id) => (
            <DropdownMenuRadioItem key={id} value={id} className="kd-dp-item gap-2.5">
              <DialIcon id={id} />
              {name(id)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
