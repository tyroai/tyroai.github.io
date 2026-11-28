import { TyroLayer } from "./dials/TyroLayer"

/**
 * Kadranın üstündeki HTML katmanı (yüze özgü): Tyro'nun maskotu, balonu ve hızlı menüsü. Öteki
 * yüzlerde katman yok. Küreden "TYRO'ya anlat" (Türkçede; öteki dillerde "TYRO'ya sor") ve basılı tutup bırakmak kartın sohbet çubuğuna gider.
 */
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
      onPrepare={actions.prepare}
      onSummary={actions.summary}
      onAddFocus={actions.addFocus}
      onTalk={actions.talk}
    />
  )
}
