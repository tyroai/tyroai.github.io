import "./doneMark.css"

/**
 * Tamamlanan görevin işareti ("Tamamla"nın yerine): yeşil daire büyüyerek gelir, onay çizgisi
 * çizilir, yanında "Tamamlandı". Yalnız transform, opacity ve çizgi ofseti canlanır; azaltılmış
 * harekette doğrudan son hâli. Durumu ekran okuyucuya da söyler.
 */
export function DoneMark({ t }) {
  return (
    <span className="kd-done" role="status">
      <span className="kd-done-ic" aria-hidden="true">
        <svg viewBox="0 0 16 16">
          <path d="M4.2 8.4 6.9 11 11.8 5.3" />
        </svg>
      </span>
      {t("kadran.act.completed")}
    </span>
  )
}
