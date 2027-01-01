import { Link } from "react-router-dom"
import { useLocale } from "@/hooks/useLocale"
import { hhmm } from "../lib/dayModel"
import { InviteAnswer } from "./InviteAnswer"
import { NoteActs } from "./NoteActs"
import { NoteDetail } from "./NoteDetail"
import { rowAction } from "./rowAction"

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
          {
}
          <span className="kd-row-act">{rowAction(x, 0, actions, t)}</span>
        </li>
      ))}
    </ul>
  )
}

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
          <NoteDetail detail={x.detail}>
            <span className="kd-main" tabIndex={x.detail ? 0 : undefined}>
              <b>{x.title}</b>
              <span data-private="">{x.meta}</span>
            </span>
          </NoteDetail>
          {x.acts ? (
            <NoteActs x={x} />
          ) : x.invite ? (
            <InviteAnswer item={x.invite} onAnswer={onAnswer} />
          ) : x.to && x.handed ? (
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
