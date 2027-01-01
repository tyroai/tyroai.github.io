// Aday bayiler: başvuru hattında bugün açık duranlar. Uygunluk puanı burada değil, state/growth.js'te hesaplanır.
import { rng } from "@tyro/ui/lib/rng.js"
import { CITIES } from "@tyro/world/cities.js"
import { DOCS, STAGES } from "./catalog.js"
import { fakePerson } from "./names.js"
import { SET } from "./sets.js"
import { workday } from "./world.js"

// [istediği yer (SPOTS adı + plaka), adım, adımda gün, deneyim (yıl), sermaye 1-4, belge (4 hane), kaynak]
const ROWS = [
  ["Yunusemre", 45, 3, 9, 11, 4, "1110", "Tavsiye"], ["Haliliye", 63, 2, 17, 6, 3, "1101", "Fuar"], ["İpekyolu", 65, 1, 6, 4, 2, "1100", "Web"], ["Kdz. Ereğli", 67, 3, 26, 8, 3, "1110", "Tavsiye"], ["Kadıköy", 34, 2, 11, 9, 4, "1111", "Web"],
  ["Bandırma", 10, 4, 12, 7, 3, "1111", "Mevcut işletme"], ["Merkez", 3, 1, 19, 3, 2, "1000", "Web"], ["Artuklu", 47, 0, 2, 5, 2, "1000", "Web"], ["Merkez", 19, 2, 5, 6, 3, "1100", "Fuar"], ["Çiftlikköy", 77, 4, 6, 10, 3, "1111", "Tavsiye"],
  ["Salihli", 45, 0, 4, 2, 1, "0000", "Web"], ["Dörtyol", 31, 1, 8, 5, 2, "1100", "Web"], ["Merkez", 64, 0, 1, 7, 3, "1100", "Tavsiye"], ["Lüleburgaz", 39, 1, 3, 9, 3, "1110", "Mevcut işletme"],
]
const NAMES = ["Hülya Gökdere", "Rafet Sarnıç", "Nuray Kirazlı", "Yeliz Cevizli", "İlker Hanyeri", "Fikret Çıralı", "Cihan Benlice", "Berrin Dutluk", "Nilay Rüzgârlı", "Taner Ovacık", "Müge Elmacık", "Sadık Göçerler", "Pervin Uğurca", "Bora İncirli"]
const HUBS = ["Merkez", "Çarşı", "Sanayi", "İstasyon", "Yeni Mahalle", "Üniversite", "Garaj"]
const SOURCES = [["Web", 46], ["Tavsiye", 21], ["Fuar", 14], ["Mevcut işletme", 11], ["Sosyal medya", 8]]
/** Bir adayın ortak alanları */
function make(i, { name, spot, plate, lat, lon, stage, wait, years, capital, docs, source }) {
  const r = rng(`${SET.seed}aday:${i}`), since = workday(-wait), before = STAGES.slice(0, stage).reduce((s, x) => s + Math.round(x.days * r.between(0.7, 1.25)), 0)
  return { id: `a-${String(i + 1).padStart(2, "0")}`, name, spot, plate, ...(lat ? { lat, lon } : null), stage, since, applied: since - before, years, capital, source, docs: Object.fromEntries(DOCS.map(([id], k) => [id, docs[k] === "1"])), phone: `+90 555 010 ${10 + ((60 + i) % 90)} ${pad((11 + i * 6) % 100)}`, mail: `aday${pad(i + 1)}@posta.example`, front: r.int(0, 3) }
}
const pad = (n) => String(n).padStart(2, "0")
const known = ROWS.map(([spot, plate, stage, wait, years, capital, docs, source], i) => make(i, { name: NAMES[i], spot, plate, stage, wait, years, capital, docs, source }))
/** Gerçek hat kalabalıktır: her ilden başvuru gelir, çoğu ilk iki adımda durur */
const crowd = (() => {
  const r = rng(`${SET.seed}hat`), pairs = CITIES.map((c) => [c, c.pop ** 0.62])
  return Array.from({ length: 128 }, (_, k) => {
    const c = r.weighted(pairs), stage = r.weighted([[0, 52], [1, 34], [2, 9], [3, 4], [4, 1]]), d = STAGES[stage].days, a = r.between(0, 6.283), far = r.between(0.02, 0.17)
    return make(ROWS.length + k, { name: fakePerson(`${SET.seed}aday:${k}`), spot: r.pick(HUBS), plate: c.plate, lat: c.lat + Math.sin(a) * far * 0.8, lon: c.lon + Math.cos(a) * far, stage, wait: Math.max(0, Math.round(d * Math.abs(r.gauss(0.55, 0.5)))), years: r.int(0, 15), capital: r.weighted([[1, 3], [2, 5], [3, 4], [4, 2]]), docs: Array.from({ length: 4 }, (_, j) => (r.chance(0.3 + stage * 0.18 - j * 0.06) ? "1" : "0")).join(""), source: r.weighted(SOURCES) })
  })
})()
export const CANDIDATES = [...known, ...crowd]
