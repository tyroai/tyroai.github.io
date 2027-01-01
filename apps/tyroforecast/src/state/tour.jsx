// "Nasıl okunur?": altı ışık, her biri sahnenin elle tutulan bir yerinde. at: data-light ya da lightTarget adı.
import { go } from "@tyro/ui"
import { view } from "./store.js"

const bare = () => { if (!window.location.hash.startsWith("#/ufuk")) go("ufuk"); view.set({ prism: false }) }
export const TOUR = [
  { at: "bugun", before: bare, text: "Küre bugün. Geçmişe sürükle, tahmini sına." },
  { at: "gelecek", before: bare, text: "Işık olası gelecekler: sıklaştığı yer daha olası." },
  { at: "taslar", before: bare, text: "Taşlar ışığı büker. Kampanyayı sürükle, uzat, dışarı at." },
  { at: "kollar", before: bare, text: "Kolu oynat: yeni ışık yanar, eskisi gümüş kalır." },
  { at: "tayf", before: () => { bare(); view.set({ prism: true }) }, text: "Cam, ışığı nedenlerine ayırır. Sağa it, yine birleşsin." },
  { at: "raf", before: bare, text: "Her aile kendi ufku. Dokun, ışık yalnız onda kalsın." },
]
