import { requestComposerTemplate } from "@/lib/chatBus"

export function pickPrompt(p, onPick) {
  if (p.template) {
    requestComposerTemplate({ key: p.template.key, preset: p.template.preset, text: p.text })
    return
  }
  requestComposerTemplate({ text: p.text })
  onPick(p.text)
}
