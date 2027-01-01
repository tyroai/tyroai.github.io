import { TyroLayer } from "./dials/TyroLayer"

export function DialLayer({ dialId, ctx, hoverId, dragging, actions, moment }) {
  if (dialId !== "insan") return null
  return (
    <TyroLayer
      ctx={ctx}
      hoverId={hoverId}
      dragging={dragging}
      moment={moment}
      onAsk={(prompt) => (prompt ? actions.ask(prompt) : actions.focusAsk())}
      onTell={actions.tell}
      onJoin={actions.join}
      onAddFocus={actions.addFocus}
      onTalk={actions.talk}
    />
  )
}
