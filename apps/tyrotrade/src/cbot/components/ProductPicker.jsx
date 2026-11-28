import { Segmented } from "@/cbot/ui"
import { PRODUCT_GROUPS, PRODUCT_LABEL_KEY } from "@/cbot/products"
import { useLocale } from "@/hooks/useLocale"

/** Ürün seçici: dört grup; soya seçilince küçük bir ikinci kontrol açılır (soya · küspe · yağ). */
export function ProductPicker({ value, onChange }) {
  const { t } = useLocale()
  const group = PRODUCT_GROUPS.find((g) => g.members.includes(value)) ?? PRODUCT_GROUPS[0]
  return (
    <>
      <Segmented
        value={group.id}
        onChange={(id) => {
          const next = PRODUCT_GROUPS.find((g) => g.id === id)
          if (next) onChange(next.members[0])
        }}
        label={t("cbot.product.pick")}
        options={PRODUCT_GROUPS.map((g) => ({ value: g.id, label: t(g.labelKey) }))}
      />
      {group.members.length > 1 ? (
        <Segmented
          value={value}
          onChange={onChange}
          label={t(group.labelKey)}
          options={group.members.map((m) => ({ value: m, label: t(PRODUCT_LABEL_KEY[m]) }))}
        />
      ) : null}
    </>
  )
}
