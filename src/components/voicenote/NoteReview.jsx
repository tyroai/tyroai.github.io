import { HugeiconsIcon } from "@hugeicons/react"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import UserIcon from "@hugeicons/core-free-icons/UserIcon"
import TaskDone01Icon from "@hugeicons/core-free-icons/TaskDone01Icon"
import { useLocale } from "@/hooks/useLocale"
import { localDayKey } from "@/lib/todo"
import { dueLabel } from "@/lib/todoInsights"

/** Son tarih çipi: görünen etiket + üstünde saydam yerel tarih seçici (dokunmatikte doğal seçici). */
function DueChip({ item, onEdit, today }) {
  const { t, locale } = useLocale()
  const label = dueLabel(item.due, today, t, locale) ?? t("voiceNote.addDue")
  return (
    <span className="vn-chip" data-empty={item.due ? undefined : ""}>
      <HugeiconsIcon icon={Calendar03Icon} strokeWidth={1.9} aria-hidden="true" />
      <span className="num">{label}</span>
      <input
        type="date"
        aria-label={t("voiceNote.due", { title: item.title })}
        value={item.due ?? ""}
        min={today}
        onChange={(e) => onEdit(item.id, { due: e.target.value || null })}
      />
    </span>
  )
}

/** Tek madde: seçim kutusu, düzenlenebilir başlık, tarih ve kişi çipleri, dayandığı söz. */
function ItemRow({ item, on, flow, today }) {
  const { t } = useLocale()
  return (
    <li className="vn-item" data-off={on ? undefined : ""}>
      <button
        type="button"
        role="checkbox"
        aria-checked={on}
        aria-label={t("voiceNote.pick", { title: item.title })}
        className="vn-check"
        onClick={() => flow.toggle(item.id)}
      >
        {on && <HugeiconsIcon icon={Tick02Icon} strokeWidth={2.4} aria-hidden="true" />}
      </button>
      <div className="vn-item-body">
        {/* Çok satırlı: uzun görev adı kesilmeden okunur ve düzeltilir (boy içerikle büyür). */}
        <textarea
          className="vn-title no-ios-zoom"
          rows={1}
          value={item.title}
          maxLength={255}
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
          aria-label={t("voiceNote.titleLabel")}
          onChange={(e) => flow.edit(item.id, { title: e.target.value })}
          data-private=""
        />
        <div className="vn-meta">
          <DueChip item={item} onEdit={flow.edit} today={today} />
          {item.person && (
            <span className="vn-chip" data-static="">
              <HugeiconsIcon icon={UserIcon} strokeWidth={1.9} aria-hidden="true" />
              <span data-private="">{item.person}</span>
            </span>
          )}
        </div>
        {item.evidence && (
          <p className="vn-evidence" data-private="">
            “{item.evidence}”
          </p>
        )}
      </div>
    </li>
  )
}

/**
 * TYRO'nun çıkardığı maddeler: hepsi seçili gelir, kişi istemediğini bırakır, başlığı ve tarihi
 * düzeltir. Madde yoksa nedeni (ajanın notu) ve notu tek görev olarak ekleme yolu.
 */
export function NoteReview({ flow }) {
  const { t } = useLocale()
  const today = localDayKey()
  if (!flow.items.length)
    return (
      <div className="vn-empty">
        <HugeiconsIcon icon={TaskDone01Icon} strokeWidth={1.6} aria-hidden="true" />
        <p className="vn-empty-title">{t("voiceNote.none")}</p>
        {flow.notes && <p className="vn-empty-why">{flow.notes}</p>}
        <button type="button" className="vn-link" onClick={flow.asWhole}>
          {t("voiceNote.asWhole")}
        </button>
      </div>
    )
  return (
    <div className="vn-review">
      <p className="vn-found" aria-live="polite">
        {t("voiceNote.found", { n: flow.items.length })}
      </p>
      <ul className="vn-list">
        {flow.items.map((x) => (
          <ItemRow key={x.id} item={x} on={flow.picked.has(x.id)} flow={flow} today={today} />
        ))}
      </ul>
      {flow.notes && <p className="vn-hint">{flow.notes}</p>}
    </div>
  )
}
