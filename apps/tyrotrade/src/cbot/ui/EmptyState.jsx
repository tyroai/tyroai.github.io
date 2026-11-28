import { HugeiconsIcon } from "@hugeicons/react"

/** Boş ya da erişilemeyen durum: ne olduğunu söyler, mümkünse sonraki adımı (HIG › Writing). */
export function EmptyState({ icon, title, children, action }) {
  return (
    <div className="cbot-empty" role="status">
      {icon ? <HugeiconsIcon icon={icon} size={28} strokeWidth={1.5} /> : null}
      {title ? <h3 className="t-head">{title}</h3> : null}
      {children ? <p className="t-callout">{children}</p> : null}
      {action}
    </div>
  )
}
