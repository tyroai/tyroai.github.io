import { SpeakingCore } from "./SpeakingCore"

const LIGHT_DOT = { prop: "color", mix: 0, target: [0, 0, 0] }

export function SpeakingLightCard(props) {
  return <SpeakingCore {...props} variant="light" orbMode="well" dot={LIGHT_DOT} />
}
