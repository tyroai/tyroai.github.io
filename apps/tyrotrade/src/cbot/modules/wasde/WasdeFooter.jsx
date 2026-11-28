import { Freshness } from "@/cbot/components/Freshness"
import { CardFoot, TermText } from "@/cbot/ui"
import { useLocale } from "@/hooks/useLocale"

/**
 * Kart altlığı: verinin yaşı görünür; grafiğin nasıl okunacağı, birim notu ve türetilmiş oranın yöntemi
 * "Bu rakamlar hakkında" açılırındadır. `stuId`: bu bölgede stok/kullanım kalemi varsa kimliği; yöntem
 * notu kaynağın oran verip vermediğine göre seçilir.
 */
export function WasdeFooter({ freshness, chartMode, mode, stuId }) {
  const { t } = useLocale()
  return (
    <CardFoot
      meta={<Freshness {...freshness} />}
      more={[
        chartMode ? t(`cbot.wasde.note.${mode}`) : null,
        t("cbot.wasde.note.units"),
        stuId ? <TermText>{t(`cbot.wasde.note.${stuId}`)}</TermText> : null,
      ]}
    />
  )
}
