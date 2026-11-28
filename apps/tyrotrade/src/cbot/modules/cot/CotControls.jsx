import { Controls, Field, Segmented } from "@/cbot/ui"
import { useLocale } from "@/hooks/useLocale"
import { BASES, RANGES } from "./logic"
import { BASIS_TERM } from "./terms"

/**
 * Sözleşme (birden çoksa), rapor tabanı (Futures Only / Combined — hiç karıştırılmaz) ve grafik
 * aralığı. Seçicide tabanın kısa adı durur; uzun adı kartın bağlam satırında, açıklaması ipucundadır.
 */
export function CotControls({ contracts, contract, onContract, basis, onBasis, range, onRange, showRange }) {
  const { t } = useLocale()
  return (
    <Controls>
      {contracts.length > 1 && (
        <Field label={t("cbot.cot.contract")}>
          <Segmented
            value={contract}
            onChange={onContract}
            label={t("cbot.cot.contract")}
            options={contracts.map((c) => ({ value: c.code, label: t(`cbot.cot.contract.${c.code}`) }))}
          />
        </Field>
      )}
      <Field label={t("cbot.cot.basis")}>
        <Segmented
          value={basis}
          onChange={onBasis}
          label={t("cbot.cot.basis")}
          options={BASES.map((id) => ({
            value: id,
            label: t(`cbot.cot.basis.${id}.short`),
            title: t(`cbot.term.${BASIS_TERM[id]}`),
          }))}
        />
      </Field>
      {showRange && (
        <Field label={t("cbot.cot.range")}>
          <Segmented
            value={range}
            onChange={onRange}
            label={t("cbot.cot.range")}
            options={RANGES.map((id) => ({ value: id, label: t(`cbot.cot.range.${id}`) }))}
          />
        </Field>
      )}
    </Controls>
  )
}
