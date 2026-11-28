import Target02Icon from "@hugeicons/core-free-icons/Target02Icon"
import { useLocale } from "@/hooks/useLocale"
import { hhmm } from "./lib/dayModel"
import { ConfirmCard } from "./panel/ConfirmCard"

/**
 * "Önce sor" (varsayılan) kadranın her yerindeki odak eklemesinde: TYRO balonunun Ekle'si, küre
 * menüsü, Akış satırı. Kartın üstünde yüzen onay kartı (öneri çipinin kartının aynısı) — odak
 * aralığını söyler, Vazgeç · Onayla. Telefonda alt çubuğun üstünde. `mode="skip"`: önerinin ×'ı —
 * "istemiyorum" denirse o boşlukta odak bir daha önerilmez.
 */
export function FocusConfirm({ model, mode = "add", onOk, onCancel }) {
  const { t } = useLocale()
  const win = model.items.find((x) => x.prop && x.kind === "focus")
  const range = win ? `${hhmm(win.start)}–${hhmm(win.end)}` : ""
  const k = mode === "skip" ? "skip" : "focus"
  const chip = {
    id: "kd-focus-ask",
    icon: Target02Icon,
    confirm: {
      title: t(`kadran.confirm.${k}.title`),
      desc: t(`kadran.confirm.${k}.desc`, { range }),
      ok: t(`kadran.confirm.${k}.ok`),
    },
  }
  return (
    <div className="kd-pc-float">
      <ConfirmCard chip={chip} onOk={onOk} onCancel={onCancel} />
    </div>
  )
}
