import { requestComposerTemplate } from "@/lib/chatBus"

export async function openParkedTemplate(key, readyRef) {
  try {
    await readyRef.current
  } finally {
    setTimeout(() => requestAnimationFrame(() => requestComposerTemplate({ key })), 0)
  }
}
