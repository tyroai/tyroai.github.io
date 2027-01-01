import { headerTitleKey } from "../headerWidgets/headerStore"

const OWN_TITLE = {
  "toggle:focus": "control.focus.title",
  "toggle:present": "control.present.title",
  "tool:voice": "voiceNote.open",
  "toggle:notch": "control.notch.title",
  "tool:task": "control.task.title",
  "tool:presence": "control.presence.title",
  "tool:oof": "control.oof.title",
  "tool:shortcuts": "control.sc.title",
  "tibot-rings": "control.tile.tibot",
  holiday: "control.tile.holiday",
}

export const tileTitleKey = (id) => OWN_TITLE[id] ?? headerTitleKey(id)
