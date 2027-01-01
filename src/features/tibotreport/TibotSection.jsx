import "@/lib/i18n/tibotReport"
import { AccessGate } from "@/components/common/AccessGate"
import { useLocale } from "@/hooks/useLocale"
import { useSectionAccess } from "@/hooks/useSectionAccess"
import { APP } from "./sections"
import { TyroTibotPage } from "./TyroTibotPage"

/**
 * tyroTicket bölümü (`/tyro-ticket`): tyro'nun içinde kendi menüsüyle ayrı uygulama (`lib/sections.ts`).
 * Kapı fail-closed: cevap gelene dek hiçbir şey çizilmez, yetkisiz "Erişim iste" görür.
 */
export default function TibotSection() {
  const { t } = useLocale()
  const { state, detail } = useSectionAccess(APP)
  if (state === "pending") return null
  if (state !== "granted")
    return (
      <AccessGate
        app={APP}
        state={state}
        detail={detail}
        text={(key) => t(`tibotReport.gate.${key}`)}
      />
    )
  return <TyroTibotPage />
}
