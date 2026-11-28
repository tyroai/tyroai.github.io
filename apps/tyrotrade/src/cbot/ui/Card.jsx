/**
 * Kart: başlık (Title 3), ikincil alt satır, sağda eylemler, gövde, isteğe bağlı altlık.
 * Tüm sayfalarda aynı iç boşluk ve aynı köşe; sayfa kendi boşluğunu yazmaz. Başlıkta simge yok.
 */
export function Card({ title, subtitle, actions, footer, children, className, bare }) {
  const hasHead = title || subtitle || actions
  return (
    <section className={`cbot-card${className ? ` ${className}` : ""}`}>
      {hasHead ? (
        <header className="cbot-card-head">
          <div className="cbot-card-titles">
            {title ? <h2 className="t-title2">{title}</h2> : null}
            {subtitle ? <p className="t-body">{subtitle}</p> : null}
          </div>
          {actions ? <div className="cbot-card-actions">{actions}</div> : null}
        </header>
      ) : null}
      {bare ? children : <div className="cbot-card-body">{children}</div>}
      {footer ? <footer className="cbot-card-foot t-callout">{footer}</footer> : null}
    </section>
  )
}
