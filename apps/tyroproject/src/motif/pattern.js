// Hangi projeye hangi nesne işlenir: ilki projenin yüzü (küçük arma), ötekiler şeritte ona eşlik eder. Yedi proje veri setine göre ad değiştirir, nakışı da onunla değişir.
import { slug } from "@tyro/ui"
import { SET } from "../data/sets.js"
import { OBJECTS } from "./objects.js"

const SAME = {
  "veri-golu": "gol grafik bulut", "e-fatura": "fatura zarf onay", "tahmin-v2": "egri gunes disli", "imza-yayilimi": "kalem zarf kartvizit", "butce-masasi": "kumbara hesap pasta",
  "cagri-asistani": "kulaklik balon telefon", "ilk-gun": "hediye kupa yaka", "tahsilat-takvimi": "takvim para zil", "ag-yenileme": "modem bina dugum",
}
/** sıra: bayi-portali, saha-uygulamasi, renk-asistani, depo-robotu, sevkiyat-ekrani, kutu-kamerasi, recete-arsivi */
const SEVEN = ["bayi-portali", "saha-uygulamasi", "renk-asistani", "depo-robotu", "sevkiyat-ekrani", "kutu-kamerasi", "recete-arsivi"]
const SECTOR = {
  ana: ["dukkan sepet kova", "konum telefon araba", "kova firca balon", "robot raf kutu", "kamyon ekran kutu", "kamera kutu onay", "tup kitap kova"],
  "beyaz-esya": ["camasir dukkan anahtar", "anahtar telefon buzdolabi", "mikrofon camasir balon", "robot disli raf", "ekran buzdolabi disli", "kamera camasir onay", "kitap buzdolabi dosya"],
  teknoloji: ["dizustu kilit dukkan", "sunucu anahtar konum", "kod bocek onay", "robot sunucu kutu", "ekran ay zil", "kamera cip onay", "dosya dugum kitap"],
  tarim: ["traktor basak sepet", "konum filiz gunes", "yaprak mercek balon", "robot filiz kutu", "kamyon ekran basak", "kamera cuval onay", "tup filiz dosya"],
  otomotiv: ["araba dukkan kilit", "konum lastik anahtar", "mercek araba telefon", "robot lastik raf", "ekran anahtar disli", "kamera araba kova", "kitap anahtar disli"],
  "gida-icecek": ["tabak dukkan sise", "raf konum kavanoz", "sef tencere balon", "robot kar kutu", "sise ekran kutu", "kamera sise onay", "kitap tencere kavanoz"],
  saglik: ["eczane hap sepet", "ev kalp konum", "balon takvim saat", "robot hap raf", "ekran koltuk saat", "kamera hap onay", "dosya kalp hap"],
}[SET.id]
const MOTIF = Object.fromEntries([...Object.entries(SAME), ...SEVEN.map((id, i) => [SET.projects?.[id] ? slug(SET.projects[id].name) : id, SECTOR[i]])].map(([id, s]) => [id, s.split(" ")]))
/** Projenin nesneleri, ilki yüzü */
export const motif = (pr) => MOTIF[pr] ?? ["onay"]
const paths = new Map()
/** Nesnenin parçaları [{ ink, a (derece), p (Path2D), w? }] */
export const parts = (name) => { if (!paths.has(name)) paths.set(name, OBJECTS[name].map(([ink, a, d, w]) => ({ ink, a: ((a % 180) + 180) % 180, p: new Path2D(d), w }))); return paths.get(name) }
