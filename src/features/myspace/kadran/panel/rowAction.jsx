import { itemAct, meetAction } from "../lib/meetPhase"
import { DoneMark } from "./DoneMark"
import { InviteAnswer } from "./InviteAnswer"
import { SkipFocus } from "../SkipFocus"

export function rowAction(x, now, actions, t, past = false) {
  if (past && ("at" in x || x.prop)) return null
  if ("at" in x) {
    if (!x.act) return null
    const run = () =>
      x.act.type === "addFocus"
        ? actions.addFocus()
        : x.act.type === "ask"
          ? actions.ask(x.act.prompt)
          : null
    return (
      <>
        {x.act.type === "addFocus" && <SkipFocus actions={actions} t={t} row />}
        <button type="button" className="kd-soft kd-press" onClick={run}>
          {t(x.actLabel ?? "kadran.act.open")}
        </button>
      </>
    )
  }
  if (x.prop)
    return (
      <>
        <SkipFocus actions={actions} t={t} row />
        <button type="button" className="kd-soft kd-press" onClick={actions.addFocus}>
          {t("kadran.act.add")}
        </button>
      </>
    )
  if (x.kind === "task" && x.done) return <DoneMark t={t} />
  if (x.kind === "task" && !x.done)
    return (
      <button type="button" className="kd-soft kd-press" onClick={() => actions.complete(x)}>
        {t("kadran.act.done")}
      </button>
    )
  if (x.invite && itemAct(x, now) === "answer")
    return <InviteAnswer item={x} onAnswer={actions.answer} />
  if (x.kind !== "meet") return null
  const act = meetAction(x, now)
  if (act === "join")
    return (
      <button type="button" className="kd-soft kd-press" onClick={() => actions.join(x)}>
        {t("kadran.act.join")}
      </button>
    )
  if (act === "prepare" && !past)
    return (
      <button type="button" className="kd-soft kd-press" onClick={() => actions.prepare(x)}>
        {t("kadran.act.prepare")}
      </button>
    )
  if (act === "summary")
    return (
      <button type="button" className="kd-soft kd-press" onClick={() => actions.summary(x)}>
        {t("calendar.summary")}
      </button>
    )
  return null
}
