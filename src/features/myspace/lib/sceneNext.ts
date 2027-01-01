import { dueScene, type BuiltIn, type SceneSignals, type SceneState } from "./scenes"

export interface NextScene {
  scene: BuiltIn
  at: Date
  tomorrow: boolean
}

const QUIET: SceneSignals = { firstMeeting: null, lastMeetingEnd: null, trip: false }
const DAY_MIN = 24 * 60

export function nextScene(state: SceneState, signals: SceneSignals, now: Date): NextScene | null {
  const due = dueScene(state, signals, now)
  const start = new Date(now)
  start.setSeconds(0, 0)
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime()
  for (let m = 1; m <= DAY_MIN; m++) {
    const at = new Date(start.getTime() + m * 60_000)
    const tomorrow = at.getTime() >= midnight
    if (tomorrow && at.getHours() < 6) continue
    const next = dueScene(state, tomorrow ? QUIET : signals, at)
    if (next && next !== due && next !== state.scene) return { scene: next, at, tomorrow }
  }
  return null
}
