import "./welcomeBackdrop.css"

export function WelcomeBackdrop({ sky }) {
  return (
    <span aria-hidden="true" className="welcome-bg" data-sky={sky ?? undefined}>
      <span className="welcome-aura welcome-aura-a" />
      <span className="welcome-aura welcome-aura-b" />
      {sky && <span className="welcome-sky" />}
      <span className="welcome-grain" />
      <span className="welcome-statusbar" />
    </span>
  )
}
