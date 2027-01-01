import "./doneMark.css"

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
