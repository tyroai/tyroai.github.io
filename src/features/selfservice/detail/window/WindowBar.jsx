import AiChat02Icon from "@hugeicons/core-free-icons/AiChat02Icon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon"
import QuillWrite02Icon from "@hugeicons/core-free-icons/QuillWrite02Icon"
import { RecordBar, RecordButton } from "@/components/record-window/RecordBar"
import { useLocale } from "@/hooks/useLocale"
import { RecordMoreMenu } from "../RecordMoreMenu"
import { useRecordForm } from "../useRecordForm"
import { DraftButtons } from "../../v2/DraftButtons"
import { RecordCrumb } from "./RecordCrumb"
import { useDraftActions } from "../../v2/useDraftActions"

// Taslağın ikincil eylemi: PC'de yazılı; dokunmatik üst şeritte ve dar alt şeritte simge
// (`recordWindow.css` › .rw-draft). Sil kırmızı yazıyla.
function BarIcon({ icon, label, onClick, disabled, danger }) {
  return (
    <RecordButton
      icon={icon}
      className={danger ? "rw-draft rw-draft--danger" : "rw-draft"}
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
    >
      <span className="rw-draft-label">{label}</span>
    </RecordButton>
  )
}

function BarPrimary({ icon, label, onClick, disabled, danger, busy }) {
  return (
    <RecordButton
      icon={icon}
      variant="primary"
      className={danger ? "rw-btn--danger" : undefined}
      onClick={onClick}
      disabled={disabled}
      aria-busy={busy || undefined}
    >
      {label}
    </RecordButton>
  )
}

/**
 * Pencerenin üst şeridi (macOS penceresi gibi): solda kaydın yolu (`RecordCrumb`), sağda eylemler
 * (`RecordActions`). Telefonda şerit yok: aynı eylemler çekmecenin alt şeridinde (`RecordSheet`).
 */
export function WindowBar({ record, person, onAsk, onClose }) {
  const { t } = useLocale()
  return (
    <RecordBar
      title={<RecordCrumb record={record} />}
      onClose={onClose}
      closeLabel={t("selfService.close")}
    >
      <RecordActions record={record} person={person} onAsk={onAsk} />
    </RecordBar>
  )
}

/**
 * Kaydın eylemleri, sırayla: TYRO'ya sor, "⋯" (`RecordMoreMenu`: bağlantıyı kopyala · ERP'de göster
 * · yazdır) ve tek birincil eylem (izinde İmzala & Mail, masrafta Mail gönder; formu olmayan kayıtta
 * yok). Listedeki satırın düğmeleri (`RowActions`) aynı sözlük ve sırayla. İmza/mail penceresi
 * (`form.dialog`) portalda açılır.
 */
export function RecordActions({ record, person, onAsk }) {
  const { t } = useLocale()
  const form = useRecordForm(record, person)
  // Self Servis v2 taslağı: Düzenle · Sil · Onaya gönder, satırın şeridiyle aynı (`RowActions`).
  const draft = useDraftActions(record)
  return (
    <>
      {/* Taslağın ana eylemi (Onaya gönder) varsa TYRO simgeye iner: telefonda şerit taşmasın. */}
      <RecordButton
        icon={AiChat02Icon}
        variant={draft?.submit ? "icon" : undefined}
        onClick={() => onAsk(record)}
        aria-label={t("selfService.askTyro")}
      >
        {draft?.submit ? null : t("selfService.action.tyro")}
      </RecordButton>
      <RecordMoreMenu
        record={record}
        form={form}
        trigger={
          <RecordButton
            icon={MoreHorizontalIcon}
            variant="icon"
            aria-label={t("selfService.window.more")}
          />
        }
      />
      {draft && <DraftButtons actions={draft} Icon={BarIcon} Primary={BarPrimary} />}
      {form.available && (
        <RecordButton
          icon={form.sign ? QuillWrite02Icon : Mail01Icon}
          variant="primary"
          onClick={form.send}
        >
          {t(form.sign ? "selfService.form.sign" : "selfService.form.mail")}
        </RecordButton>
      )}
      {form.dialog}
    </>
  )
}
