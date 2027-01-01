// Grubun ofis ve tesisleri: bütün tyro uygulamalarında AYNI adres ve santral. Hepsi uydurmadır.
// Santraller şehir koduyla; Maslak'ınki ortak kadrodaki Ömer'in ofis hattıdır. `geo` mahallenin yaklaşık yeridir.
import { ME } from "./roster.js"

const o = (id, kind, name, company, city, zip, address, phone, geo, country = "Türkiye") => ({ id, kind, name, company, city, country, zip, address, phone, geo })
export const OFFICES = [
  o("maslak", "hq", "Maslak", "TYHL", "İstanbul", "34485", "Maslak Mah. Işık Sok. No: 7, Sarıyer / İstanbul", ME.office, [41.1085, 29.0185]),
  o("gebze", "facility", "Gebze", "TYBO", "Kocaeli", "41400", "Organize Sanayi Bölgesi 12. Cad. No: 4, Gebze / Kocaeli", "+90 262 010 01 40", [40.8028, 29.4307]),
  o("korfez", "port", "Körfez", "TYLJ", "Kocaeli", "41780", "Liman Yolu Cad. No: 21, Körfez / Kocaeli", "+90 262 010 01 50", [40.7669, 29.7836]),
  o("kayseri", "facility", "Kayseri", "TYYK", "Kayseri", "38070", "Organize Sanayi Bölgesi 31. Cad. No: 18, Kayseri", "+90 352 010 01 60", [38.7322, 35.4853]),
  o("duzce", "facility", "Düzce", "TYIZ", "Düzce", "81100", "Beyköy OSB 5. Cad. No: 9, Düzce", "+90 380 010 01 70", [40.8438, 31.1565]),
  o("alsancak", "office", "Alsancak", "TYDZ", "İzmir", "35220", "Alsancak Mah. Rıhtım Cad. No: 33, Konak / İzmir", "+90 232 010 01 20", [38.4362, 27.1428]),
  o("sogutozu", "office", "Söğütözü", "TYEN", "Ankara", "06510", "Söğütözü Mah. Rüzgâr Sok. No: 2, Çankaya / Ankara", "+90 312 010 01 10", [39.9112, 32.7989]),
  o("manisa", "facility", "Manisa", "TYBO", "Manisa", "45030", "OSB 4. Kısım Kavak Sok. No: 11, Yunusemre / Manisa", "+90 236 010 01 80", [38.6191, 27.4289]),
  o("nilufer", "office", "Nilüfer", "TYBO", "Bursa", "16140", "Nilüfer Mah. İpek Sok. No: 14, Nilüfer / Bursa", "+90 224 010 01 90", [40.219, 28.9335]),
  o("lara", "office", "Lara", "TYDZ", "Antalya", "07230", "Lara Mah. Turunç Sok. No: 6, Muratpaşa / Antalya", "+90 242 010 02 10", [36.8524, 30.7586]),
  o("samsun", "office", "Samsun", "TYYK", "Samsun", "55070", "Kıyı Mah. Poyraz Sok. No: 23, İlkadım / Samsun", "+90 362 010 02 20", [41.2867, 36.33]),
  o("antep", "facility", "Şehitkâmil", "TYLJ", "Gaziantep", "27060", "Fıstıklık Mah. Bakır Sok. No: 8, Şehitkâmil / Gaziantep", "+90 342 010 01 30", [37.0732, 37.3709]),
  o("adana", "office", "Seyhan", "TYBO", "Adana", "01130", "Portakal Mah. Seyhan Sok. No: 17, Seyhan / Adana", "+90 322 010 02 40", [37.0, 35.3213]),
]
/** Dış ticaretin yurt dışındaki iki masası */
export const OFFICES_ABROAD = [
  o("dubai", "office", "Business Bay", "TYDZ", "Dubai", "", "Lantern Street 7, Business Bay, Dubai", "", null, "Birleşik Arap Emirlikleri"),
  o("amsterdam", "office", "Houthavens", "TYDZ", "Amsterdam", "", "Lantaarnkade 21, Houthavens, Amsterdam", "", null, "Hollanda"),
]
export const officeById = (id) => OFFICES.find((x) => x.id === id) ?? OFFICES_ABROAD.find((x) => x.id === id) ?? OFFICES[0]

// Kişinin çalıştığı grup şirketi ve ofisi: tek kural burada
const FIRM = { "Hakan Soylu": "TYDZ", "Rıza Dinç": "TYDZ", "Tuna Erdoğan": "TYEN", "Okan Tezel": "TYEN", "Ferit Gökçe": "TYEN", "Barış Taşkın": "TYLJ", "Levent Baykal": "TYLJ", "Berk Aydıner": "TYLJ", "Mert Aksoy": "TYLJ", "Umut Keskin": "TYYK", "Volkan Seren": "TYYK", "Sinem Varol": "TYYK", "Nehir Sağlam": "TYYK", "Elvan Gür": "TYYK", "Oğuz Yaman": "TYIZ", "Aslı Tuncer": "TYIZ", "Tülin Erez": "TYIZ", "Begüm Ateş": "TYIZ" }
const HOLDING = ["Yönetim", "Finans", "Hukuk", "İnsan Kaynakları"]
/** Kadrodaki kişinin grup şirketi (kod) */
export const firmOf = (p) => FIRM[p.name] ?? (HOLDING.includes(p.dept) ? "TYHL" : p.dept === "Bayi Ağı" || p.dept === "Operasyon" ? "TYBO" : "TYTC")
const HOME = { TYHL: "maslak", TYTC: "maslak", TYLJ: "korfez" }
/** Kadrodaki kişinin ofisi: şehrindeki, varsa şirketinin ofisi */
export function officeOf(p) {
  const home = HOME[firmOf(p)]
  return OFFICES.find((x) => x.city === p.city && (!home || x.id === home)) ?? OFFICES.find((x) => x.city === p.city) ?? OFFICES[0]
}
/** "İstanbul · Maslak"; yeri şehrinin adını taşıyorsa yalnız şehir */
export const officeLine = (x) => (x.name === x.city ? x.city : `${x.city} · ${x.name}`)
