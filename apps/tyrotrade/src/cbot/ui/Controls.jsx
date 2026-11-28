/** Süzgeç satırı: seçiciler, bölümlü kontroller ve düğmeler aynı hizada, aynı boşlukla dizilir. */
export function Controls({ children }) {
  return <div className="cbot-controls">{children}</div>
}

/** Etiketli kontrol (HIG: giriş metni): solda kısa ad, sağında kontrol. */
export function Field({ label, children }) {
  return (
    <div className="cbot-field" role="group" aria-label={label}>
      <span className="cbot-field-label" aria-hidden="true">
        {label}
      </span>
      {children}
    </div>
  )
}
