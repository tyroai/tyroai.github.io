import { SpeakingCore } from "./SpeakingCore"

const GRAVITY_DOT = { prop: "color", mix: 0, target: [0, 0, 0] }

export function SpeakingGravityCard(props) {
  return <SpeakingCore {...props} variant="gravity" orbMode="well" dot={GRAVITY_DOT} />
}
