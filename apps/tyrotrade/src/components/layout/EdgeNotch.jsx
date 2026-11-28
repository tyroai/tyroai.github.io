import { useState } from "react"
import { motion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import CalendarAdd01Icon from "@hugeicons/core-free-icons/CalendarAdd01Icon"
import CloudServerIcon from "@hugeicons/core-free-icons/CloudServerIcon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import { CalendarPopover } from "@/components/common/CalendarPopover"
import { FilesPopover } from "@/components/common/FilesPopover"
import { MailPopover } from "@/components/common/MailPopover"
import { CalendarAdd01Icon as AnimatedCalendarIcon } from "@/components/ui/calendar-add-01"
import { Mail01Icon as AnimatedMailIcon } from "@/components/ui/mail-01"
import { useEdgeNotchDesign } from "@/hooks/useEdgeNotchDesign"
import { useEdgeNotchOpen } from "@/hooks/useEdgeNotchOpen"
import { useLocale } from "@/hooks/useLocale"
import { useWhatsNewCardStyle } from "@/hooks/useWhatsNewCardStyle"
import {
  NOTCH_COLLAPSED_X,
  NOTCH_ENTER_X,
  NOTCH_SHELL_CLASS,
  NOTCH_TOP,
} from "@/lib/edgeNotchGeometry"
import { writeEdgeNotchOpen } from "@/lib/edgeNotchState"
import { cn } from "@/lib/utils"
import { NotchShell } from "./NotchShell"
import { OneNoteSlot } from "./OneNoteSlot"
import { RailButton } from "./RailButton"
import { useNotchCounts } from "./useNotchCounts"

/**
 * SAĞ KENAR ÇENTİĞİ — tyro'nun çentiği: Posta · Takvim · Dosyalar · OneNote. Yalnız Panel ve Sohbet'te
 * (`DashboardLayout`) ve yalnız `lg`+; altında `MobileNotch`. Bu sayfalarda header'da posta,
 * takvim ve dosya düğmesi YOK, üçü burada; öteki sayfalarda ikisi de yok.
 *
 * Tıklama header'ın AYNI panellerini açar (`trigger` prop'u): panel rayın solunda açılır.
 *
 * Aç/kapa: sol kenardaki dikey tutamak; ray sağa kayar, yalnız şerit kalır. Tercih bu
 * tarayıcıda (`lib/edgeNotchState.js`), varsayılan AÇIK. Kayma `translateX`, `display`
 * değil: kapalıyken de mount kalır, sayılar hazır bekler.
 *
 * ⚠️ `position: fixed`: içerik kartı görüntü alanından 8px içeride bitiyor; `absolute` ray
 * kartın kenarına dayanır ve omuz duvara değil kart kenarına akardı.
 */
export function EdgeNotch() {
  const { t } = useLocale()
  const open = useEdgeNotchOpen()
  const [panel, setPanel] = useState(null)
  // Palet kabuğunun zemini Yenilikler kartının seçili görünümünü izler.
  const cardVariant = useWhatsNewCardStyle() === "speakinglight" ? "light" : "gravity"
  const design = useEdgeNotchDesign()
  const counts = useNotchCounts()
  const toggle = (name) => (o) => setPanel(o ? name : null)

  return (
    <motion.nav
      data-slot="edge-notch"
      data-open={open ? "" : undefined}
      aria-label={t("notch.aria")}
      initial={{ x: NOTCH_ENTER_X, opacity: 0 }}
      animate={{ x: open ? "0%" : NOTCH_COLLAPSED_X, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 28, mass: 0.9 }}
      style={{ top: NOTCH_TOP }}
      // Genişlik LİTERAL: Tailwind kaynağı metin olarak tarar, şablon ifadesinden sınıf üretmez.
      className="fixed right-0 z-30 hidden w-[5.625rem] lg:block"
    >
      <NotchShell design={design} cardVariant={cardVariant} className={cn(NOTCH_SHELL_CLASS, "w-full")}>
        {/* Aç/kapa tutamağı: sol kenarın ortasında paletin renginde dikey çizgi; üstüne gelince
            oka döner. Dokunma hedefi 16×64. */}
        <button
          type="button"
          onClick={() => writeEdgeNotchOpen(!open)}
          aria-label={open ? t("notch.collapse") : t("notch.expand")}
          aria-expanded={open}
          className="group/handle absolute left-0 top-1/2 z-10 flex h-16 w-4 -translate-y-1/2 items-center justify-center rounded-r-lg outline-none focus-visible:ring-2 focus-visible:ring-[var(--notch-focus)]"
        >
          <span
            aria-hidden="true"
            className="h-7 w-[0.1875rem] rounded-full bg-[linear-gradient(to_bottom,var(--notch-hot-1),var(--notch-hot-2),var(--notch-hot-3))] shadow-[0_0_6px_color-mix(in_oklch,var(--notch-hot-2)_45%,transparent)] transition-all group-hover/handle:h-8 group-hover/handle:opacity-0"
          />
          <HugeiconsIcon
            icon={ArrowLeft01Icon}
            aria-hidden="true"
            className={cn(
              "absolute size-3.5 text-[var(--notch-hot-2)] opacity-0 transition-opacity group-hover/handle:opacity-90",
              open && "rotate-180",
            )}
            strokeWidth={2.2}
          />
        </button>
        {/* Kapalıyken raydaki düğmeler ekranın dışında: Tab onlara gitmesin (inert), yalnız tutamak. */}
        <div className="contents" inert={!open}>
        <MailPopover
          side="left"
          align="center"
          open={panel === "mail"}
          onOpenChange={toggle("mail")}
          trigger={
            <RailButton
              icon={Mail01Icon}
              animatedIcon={AnimatedMailIcon}
              label={t("notch.mail")}
              count={counts.mail}
              accent="var(--notch-hot-1)"
              delay={0.35}
            />
          }
        />
        <CalendarPopover
          side="left"
          align="center"
          open={panel === "calendar"}
          onOpenChange={toggle("calendar")}
          trigger={
            <RailButton
              icon={CalendarAdd01Icon}
              animatedIcon={AnimatedCalendarIcon}
              label={t("notch.calendar")}
              count={counts.calendar}
              accent="var(--notch-hot-2)"
              delay={0.45}
            />
          }
        />
        <FilesPopover
          side="left"
          align="center"
          open={panel === "files"}
          onOpenChange={toggle("files")}
          trigger={
            <RailButton
              icon={CloudServerIcon}
              label={t("notch.files")}
              count={0}
              accent="var(--notch-hot-3)"
              delay={0.55}
            />
          }
        />
        <OneNoteSlot
          side="left"
          align="center"
          open={panel === "onenote"}
          onOpenChange={toggle("onenote")}
          delay={0.65}
        />
        </div>
      </NotchShell>
    </motion.nav>
  )
}
