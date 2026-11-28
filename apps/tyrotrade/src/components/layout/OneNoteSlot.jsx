import { Suspense, lazy, useState } from "react"
import Note01Icon from "@hugeicons/core-free-icons/Note01Icon"
import { Popover, PopoverTrigger } from "@/components/ui/popover"
import { useLocale } from "@/hooks/useLocale"
import { RailButton } from "./RailButton"

const loadPanel = () => import("@/components/onenote/OneNotePopover")
const OneNotePanel = lazy(() => loadPanel().then((m) => ({ default: m.OneNotePanel })))

/**
 * Çentiğin dördüncü yuvası: OneNote. Okuyucu, düzenleyici ve yeni sayfa kodu AYRI parçada (ilk
 * pakete girmez): `Popover` kökü ve düğme hep burada, YERİNDE durur — parça inerken düğme yeniden
 * mount olsa, dokunmatikte basış (üstüne gelme → bırakma arası) yarıda kalırdı. Panel gövdesi
 * kişi üstüne gelince / odaklanınca / basınca iner; basış parça inerken kaybolmaz: `open` zaten
 * doğru, panel inince açılır.
 */
export function OneNoteSlot({ side, align, open, onOpenChange, delay, className }) {
  const { t } = useLocale()
  const [wanted, setWanted] = useState(false)
  const want = () => {
    setWanted(true)
    loadPanel()
  }
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <RailButton
          icon={Note01Icon}
          label={t("notch.onenote")}
          count={0}
          accent="var(--notch-hot-1)"
          delay={delay}
          className={className}
          onPointerEnter={want}
          onFocus={want}
        />
      </PopoverTrigger>
      {(wanted || open) && (
        <Suspense fallback={null}>
          <OneNotePanel side={side} align={align} open={open} onOpenChange={onOpenChange} />
        </Suspense>
      )}
    </Popover>
  )
}
