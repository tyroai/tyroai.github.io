// Bayi yerleri: semt adı, plaka, ilçe, enlem, boylam (coğrafya gerçek), büyüklük (hedef canlı abonelik), açılış (gün önce), sadakat (yıllık yenileme olasılığı).
// Hikâyeler yalnız üreticiye parametre olarak girer: sorun satırlardan doğar, hiçbir yere metin olarak yazılmaz.
//   tanitim: [gün, adet] bir yıl önceki tanıtım gününde satış yığını · dip: son `dip` günde satış ve sadakat çöker · hot: son 200 günde satış hızlanır · iade: son kapanan ayda iade yığını · bitis: sözleşme bitişi (gün)
import { rng } from "@tyro/ui/lib/rng.js"
import { SET } from "./sets.js"

const MAP = [
  ["Moda", 34, "Kadıköy", 40.984, 29.03, 214, 1610, 0.84], ["Levent", 34, "Beşiktaş", 41.08, 29.012, 131, 1480, 0.81], ["Nişantaşı", 34, "Şişli", 41.05, 28.993, 96, 1220, 0.79],
  ["Ataşehir", 34, "Ataşehir", 40.985, 29.11, 118, 1340, 0.82], ["Güneşli", 34, "Bağcılar", 41.036, 28.82, 74, 910, 0.76], ["Yakacık", 34, "Kartal", 40.918, 29.222, 58, 640, 0.8],
  ["Florya", 34, "Bakırköy", 40.985, 28.79, 83, 1050, 0.83], ["Gürpınar", 34, "Beylikdüzü", 41.005, 28.62, 47, 520, 0.78], ["Çakmak", 34, "Ümraniye", 41.03, 29.135, 66, 700, 0.8],
  ["Çengelköy", 34, "Üsküdar", 41.052, 29.066, 39, 410, 0.85], ["Kurtköy", 34, "Pendik", 40.92, 29.3, 31, 290, 0.79],
  ["Kızılay", 6, "Çankaya", 39.92, 32.854, 152, 1560, 0.82, { iade: 7 }], ["Çayyolu", 6, "Çankaya", 39.89, 32.69, 71, 860, 0.85], ["Batıkent", 6, "Yenimahalle", 39.97, 32.73, 49, 560, 0.78], ["Etlik", 6, "Keçiören", 39.968, 32.84, 42, 480, 0.75], ["Eryaman", 6, "Etimesgut", 39.983, 32.64, 28, 240, 0.8],
  ["Kordon", 35, "Konak", 38.432, 27.15, 146, 1500, 0.66, { tanitim: [-362, 15] }], ["Bostanlı", 35, "Karşıyaka", 38.462, 27.105, 87, 1100, 0.86, { hot: 1.9 }], ["Küçükpark", 35, "Bornova", 38.463, 27.215, 61, 750, 0.81], ["Şirinyer", 35, "Buca", 38.39, 27.15, 37, 430, 0.77], ["Alaçatı", 35, "Çeşme", 38.283, 26.385, 24, 330, 0.82],
  ["Nilüfer", 16, "Nilüfer", 40.215, 28.96, 112, 1280, 0.83, { dip: 125 }], ["Heykel", 16, "Osmangazi", 40.183, 29.061, 69, 940, 0.8], ["İnegöl", 16, "İnegöl", 40.078, 29.513, 33, 460, 0.79],
  ["Lara", 7, "Muratpaşa", 36.87, 30.76, 94, 1190, 0.8], ["Konyaaltı", 7, "Konyaaltı", 36.885, 30.63, 57, 680, 0.82], ["Oba", 7, "Alanya", 36.56, 32.02, 36, 390, 0.76],
  ["Çukurova", 1, "Çukurova", 37.05, 35.285, 68, 890, 0.79], ["Reşatbey", 1, "Seyhan", 37.0, 35.325, 41, 510, 0.77], ["Selçuklu", 42, "Selçuklu", 37.9, 32.48, 78, 1050, 0.83, { bitis: 41 }], ["Meram", 42, "Meram", 37.855, 32.45, 29, 350, 0.8],
  ["Şahinbey", 27, "Şahinbey", 37.055, 37.37, 64, 790, 0.76], ["İbrahimli", 27, "Şehitkamil", 37.09, 37.33, 35, 300, 0.82], ["Pozcu", 33, "Yenişehir", 36.79, 34.59, 53, 660, 0.81], ["Tarsus", 33, "Tarsus", 36.918, 34.893, 22, 270, 0.78],
  ["İzmit", 41, "İzmit", 40.766, 29.93, 62, 830, 0.8], ["Gebze", 41, "Gebze", 40.803, 29.431, 48, 590, 0.79], ["Bodrum", 48, "Bodrum", 37.045, 27.43, 44, 620, 0.78], ["Fethiye", 48, "Fethiye", 36.63, 29.12, 21, 210, 0.81],
  ["Melikgazi", 38, "Melikgazi", 38.715, 35.5, 59, 770, 0.82], ["Odunpazarı", 26, "Odunpazarı", 39.765, 30.525, 26, 49, 0.82, { hot: 1.1 }], ["Atakum", 55, "Atakum", 41.32, 36.27, 46, 540, 0.81], ["Ortahisar", 61, "Ortahisar", 40.99, 39.72, 52, 980, 0.95], ["Pamukkale", 20, "Pamukkale", 37.785, 29.09, 43, 600, 0.83],
  ["Kuşadası", 9, "Kuşadası", 37.86, 27.27, 27, 380, 0.77], ["Edremit", 10, "Edremit", 39.595, 27.025, 25, 320, 0.82], ["Kepez", 17, "Çanakkale", 40.1, 26.42, 23, 360, 0.84], ["Kaleiçi", 22, "Edirne", 41.675, 26.56, 19, 260, 0.8], ["Çorlu", 59, "Çorlu", 41.16, 27.8, 34, 450, 0.71],
  ["Serdivan", 54, "Serdivan", 40.765, 30.365, 32, 340, 0.8], ["İskenderun", 31, "İskenderun", 36.585, 36.18, 27, 370, 0.79], ["Kayapınar", 21, "Kayapınar", 37.93, 40.18, 38, 440, 0.78], ["Yeşilyurt", 44, "Yeşilyurt", 38.31, 38.25, 24, 230, 0.81], ["Yakutiye", 25, "Yakutiye", 39.905, 41.27, 21, 310, 0.8],
  ["Onikişubat", 46, "Onikişubat", 37.59, 36.9, 23, 190, 0.79], ["Çünür", 32, "Isparta", 37.82, 30.55, 18, 170, 0.83], ["Karaçayır", 14, "Bolu", 40.735, 31.6, 16, 280, 0.84], ["Kültür", 81, "Düzce", 40.84, 31.16, 15, 150, 0.8], ["Altınordu", 52, "Altınordu", 40.97, 37.88, 22, 250, 0.82],
  ["Çayeli", 53, "Çayeli", 41.07, 40.74, 14, 130, 0.86], ["Çaydaçıra", 23, "Elazığ", 38.68, 39.17, 17, 110, 0.8], ["Ürgüp", 50, "Ürgüp", 38.63, 34.912, 20, 400, 0.85], ["Zafertepe", 43, "Kütahya", 39.425, 29.98, 15, 90, 0.8], ["Kılavuz", 58, "Sivas", 39.755, 37.01, 18, 72, 0.8],
]

// Boş illerdeki aday yerler ve bayisi olan illerin henüz boş ilçeleri (ad, plaka, enlem, boylam)
export const SPOTS = [
  ["Yunusemre", 45, 38.62, 27.41], ["Akhisar", 45, 38.92, 27.84], ["Haliliye", 63, 37.17, 38.8], ["İpekyolu", 65, 38.49, 43.4], ["Kdz. Ereğli", 67, 41.26, 31.43], ["Dörtyol", 31, 36.84, 36.22], ["Artuklu", 47, 37.31, 40.73], ["Merkez", 3, 38.76, 30.54],
  ["Bandırma", 10, 40.33, 27.97], ["Merkez", 19, 40.55, 34.95], ["Merkez", 60, 40.31, 36.55], ["Merkez", 72, 37.89, 41.12], ["Çiftlikköy", 77, 40.65, 29.32], ["Merkez", 64, 38.67, 29.41], ["Kadıköy", 34, 40.99, 29.04], ["Beypazarı", 6, 40.17, 31.92], ["Lüleburgaz", 39, 41.4, 27.35], ["Salihli", 45, 38.48, 28.14],
]

/** Bölgelerin kurgusal talep katsayısı: bin kişiye düşen uygun işletme */
export const APPETITE = { Marmara: 0.98, Ege: 1.16, Akdeniz: 0.92, "İç Anadolu": 0.86, Karadeniz: 0.74, "Doğu Anadolu": 0.44, "Güneydoğu Anadolu": 0.47 }
/** Bölge temsilcileri (ortak kadrodan) */
export const REP = { Marmara: "Sıla Baran", Ege: "Esra Koçak", Akdeniz: "Mete Aslan", "İç Anadolu": "Doruk Ayan", Karadeniz: "Doruk Ayan", "Doğu Anadolu": "Mete Aslan", "Güneydoğu Anadolu": "Mete Aslan", İstanbul: "Hande Sezer" }

/** Açılış yaşı: olgun bayiler daha eski, son üç ayda açılanlar olduğu gibi */
export const ageOf = (age) => (age < 120 ? age : Math.min(1500 + (age % 190), Math.round(age * 1.34)))

/** Setin yerleri: ana sette olduğu gibi; ötekilerde büyüklükler yeniden çekilir, hikâyeler benzer büyüklükte başka bayilere geçer */
export const PLACES = SET.turn === 0 ? MAP : (() => {
  const r = rng(`yer:${SET.id}`), rank = MAP.map((_, i) => i).filter((i) => MAP[i][6] > 400).sort((a, b) => MAP[b][5] - MAP[a][5]), story = new Map()
  rank.forEach((i, k) => { if (MAP[i][8]) story.set(rank[(k + SET.turn) % Math.min(rank.length, 26)], MAP[i][8]) })
  return MAP.map(([name, plate, district, lat, lon, size, age, keep, own], i) => [name, plate, district, lat, lon, Math.max(12, Math.round(size * SET.scale * r.between(0.72, 1.3))), age, story.has(i) && story.get(i).tanitim ? 0.66 : Math.min(0.88, Math.max(0.74, keep + r.between(-0.03, 0.03))), story.get(i) ?? (own && age <= 400 ? own : undefined)])
})()
