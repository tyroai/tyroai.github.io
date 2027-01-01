// Aday bayiler: başvuru hattında bugün açık duranlar. Uygunluk puanı burada değil, state/growth.js'te hesaplanır.
import { rng } from "@tyro/ui/lib/rng.js"
import { DOCS, STAGES } from "./catalog.js"
import { workday } from "./world.js"

// [istediği yer (SPOTS adı + plaka), adım, adımda gün, deneyim (yıl), sermaye 1-4, belge (4 hane), kaynak]
const ROWS = [
  ["Yunusemre", 45, 3, 9, 11, 4, "1110", "Tavsiye"], ["Haliliye", 63, 2, 17, 6, 3, "1101", "Fuar"], ["İpekyolu", 65, 1, 6, 4, 2, "1100", "Web"], ["Kdz. Ereğli", 67, 3, 26, 8, 3, "1110", "Tavsiye"], ["Kadıköy", 34, 2, 11, 9, 4, "1111", "Web"],
  ["Bandırma", 10, 4, 12, 7, 3, "1111", "Mevcut işletme"], ["Merkez", 3, 1, 19, 3, 2, "1000", "Web"], ["Artuklu", 47, 0, 2, 5, 2, "1000", "Web"], ["Merkez", 19, 2, 5, 6, 3, "1100", "Fuar"], ["Çiftlikköy", 77, 4, 6, 10, 3, "1111", "Tavsiye"],
  ["Salihli", 45, 0, 4, 2, 1, "0000", "Web"], ["Dörtyol", 31, 1, 8, 5, 2, "1100", "Web"], ["Merkez", 64, 0, 1, 7, 3, "1100", "Tavsiye"], ["Lüleburgaz", 39, 1, 3, 9, 3, "1110", "Mevcut işletme"],
]
const NAMES = ["Hülya Gökdere", "Rafet Sarnıç", "Nuray Kirazlı", "Yeliz Cevizli", "İlker Hanyeri", "Fikret Çıralı", "Cihan Benlice", "Berrin Dutluk", "Nilay Rüzgârlı", "Taner Ovacık", "Müge Elmacık", "Sadık Göçerler", "Pervin Uğurca", "Bora İncirli"]
export const CANDIDATES = ROWS.map(([spot, plate, stage, wait, years, capital, docs, source], i) => {
  const r = rng(`aday:${i}`), since = workday(-wait), before = STAGES.slice(0, stage).reduce((s, x) => s + Math.round(x.days * r.between(0.7, 1.25)), 0)
  return { id: `a-${String(i + 1).padStart(2, "0")}`, name: NAMES[i], spot, plate, stage, since, applied: since - before, years, capital, source, docs: Object.fromEntries(DOCS.map(([id], k) => [id, docs[k] === "1"])), phone: `+90 555 010 ${60 + i} ${String(11 + i * 6).padStart(2, "0")}`, front: r.int(0, 3) }
})
