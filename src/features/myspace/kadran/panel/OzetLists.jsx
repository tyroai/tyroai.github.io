import { Link } from "react-router-dom"
import { useLocale } from "@/hooks/useLocale"
import { hhmm } from "../lib/dayModel"
import { InviteAnswer } from "./InviteAnswer"
import { rowAction } from "./rowAction"

/** Özet'te açılan "TYRO'nun N önerisi": saat · öneri · tek eylem. */
export function SugList({ items, actions, onHighlight }) {
  const { t } = useLocale()
  return (
    <ul className="kd-sugl">
      {items.map((x) => (
        <li
          key={x.id}
          className="kd-sl-row"
          data-kind="tyro"
          onPointerEnter={() => onHighlight([x.id])}
          onPointerLeave={() => onHighlight(null)}
        >
          <span className="kd-tm num">{hhmm(x.at)}</span>
          <span className="kd-main">
            <b>{x.title}</b>
            <span>{x.meta}</span>
          </span>
          {rowAction(x, 0, actions, t)}
        </li>
      ))}
    </ul>
  )
}

/** Özet'te açılan "N notu": davet, geciken görev, mesai sonrası — her biri tek eylemle. */
export function NoteList({ items, onHighlight, onAnswer, onHanded }) {
  const { t } = useLocale()
  return (
    <ul className="kd-sugl">
      {items.map((x) => (
        <li
          key={x.id}
          className="kd-sl-row"
          data-kind={x.kind}
          onPointerEnter={() => onHighlight(x.ids.length ? x.ids : null)}
          onPointerLeave={() => onHighlight(null)}
        >
          <span className="kd-dot" aria-hidden="true" />
          <span className="kd-main">
            <b>{x.title}</b>
            <span data-private="">{x.meta}</span>
          </span>
          {x.acts ? (
            // Ek notların eylemleri (bir ya da iki): bağlantı, dış adres ya da iş.
            <span className="kd-sl-acts">
              {x.acts.map((a) =>
                a.href ? (
                  <a
                    key={a.label}
                    href={a.href}
                    target="_blank"
                    rel="noreferrer"
                    className="kd-soft kd-press"
                  >
                    {a.label}
                  </a>
                ) : (
                  <button key={a.label} type="button" className="kd-soft kd-press" onClick={a.run}>
                    {a.label}
                  </button>
                ),
              )}
            </span>
          ) : x.invite ? (
            <InviteAnswer item={x.invite} onAnswer={onAnswer} />
          ) : x.to && x.handed ? (
            // İzin formu: İmzala Self Servis'te izni açar; kâğıtla verdiyse Verdim notu kaldırır.
            <span className="kd-sl-acts">
              <button
                type="button"
                className="kd-soft kd-press"
                onClick={() => onHanded?.(x.handed)}
              >
                {t("kadran.act.handed")}
              </button>
              <Link to={x.to} className="kd-soft kd-press">
                {t(x.actLabel)}
              </Link>
            </span>
          ) : x.to ? (
            <Link to={x.to} className="kd-soft kd-press">
              {t(x.actLabel)}
            </Link>
          ) : x.href ? (
            <a href={x.href} target="_blank" rel="noreferrer" className="kd-soft kd-press">
              {t(x.actLabel)}
            </a>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
