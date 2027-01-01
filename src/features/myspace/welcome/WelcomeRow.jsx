import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { OrbToken } from "./WelcomeTokens"
import "./welcomeRows.css"

export function Row({ icon, pearl, personal, children }) {
  return (
    <p className="welcome-row">
      <span aria-hidden="true" className="welcome-row-ic" data-glass={pearl ? undefined : ""}>
        {pearl ? icon : <HugeiconsIcon icon={icon} strokeWidth={1.8} />}
      </span>
      <span className="welcome-row-txt" data-private={personal ? "" : undefined}>
        {children}
      </span>
    </p>
  )
}

export function Offer({ onClick, children, ...rest }) {
  return (
    <button type="button" className="welcome-offer" onClick={onClick} {...rest}>
      <OrbToken />
      <span className="welcome-offer-txt">{children}</span>
      <HugeiconsIcon
        icon={ArrowRight01Icon}
        strokeWidth={2.4}
        aria-hidden="true"
        className="welcome-offer-go"
      />
    </button>
  )
}
