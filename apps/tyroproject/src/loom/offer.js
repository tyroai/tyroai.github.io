// Dengele önerisi: Tezgâh, Sor ve TYRO aynı kapıdan ister.
import { toast } from "@tyro/ui"
import { actions, scene } from "../state/index.js"

/** Hesabı yap ve kumaşa soluk ışıkla çiz; only: yalnız bu kişi. → önizleme açıldı mı */
export function offer(only) {
  const b = actions.previewBalance({ only })
  if (!b.moves.length) { toast(b.before ? "Boşta kimse yok, tarihi ertelemek gerek" : "Herkesin işi haftasına sığıyor"); return false }
  scene.set({ pr: null, preview: { ...b, only } })
  return true
}
