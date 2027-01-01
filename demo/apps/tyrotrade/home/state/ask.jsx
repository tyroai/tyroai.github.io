// Sor: Trade'in kendi sohbeti cevaplar (kısayol eklenmez). Anasayfadan sorulan soru hazır bağlamla oraya gider.
import { requestOpenChat, setPendingAsk } from "@/lib/chatBus"

export const MAIN_QUESTION = "Which of my ships needs me now, and what is it costing me?"
export function askTyro(question = MAIN_QUESTION, context) {
  setPendingAsk({ question, context })
  requestOpenChat()
}
