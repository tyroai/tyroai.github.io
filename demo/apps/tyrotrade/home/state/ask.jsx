// Sor: Trade'in kendi sohbeti cevaplar (kısayol eklenmez). Anasayfadan sorulan soru hazır bağlamla oraya gider.
import { requestOpenChat, setPendingAsk } from "@/lib/chatBus"
import { tx } from "./words.js"

const main = () => tx("Hangi sevkiyat şimdi beni istiyor ve bana ne kaybettiriyor?", "Which shipment needs me now, and what is it costing me?")
export function askTyro(question = main(), context) {
  setPendingAsk({ question, context })
  requestOpenChat()
}
