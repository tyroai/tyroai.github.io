// Uydurma adlar: işletmeler sıradan sözcüklerden, kişiler ortak kadroyla çakışmadan. Adlar yalnız istenince kurulur.
import { hash, rng } from "@tyro/ui/lib/rng.js"
import { SET } from "./sets.js"
import { PEOPLE } from "@tyro/world/people.js"

const A = ["Küçük", "Sakin", "Uzun", "Tatlı", "İnce", "Gizli", "Serin", "Taze", "Eski", "Yuvarlak", "Kıvrık", "Sarı", "Turuncu", "Mor", "Beyaz", "Dalgalı", "Sabahçı", "Uykulu", "Neşeli", "Kestane", "Tuzlu", "Yağmurlu", "Kuytu", "Bulutlu", "Pembe", "Yamaç", "Ihlamurlu", "Güzlük", "Çizgili", "Benekli"]
const N = ["Nar", "Defne", "Serçe", "Fincan", "Yosun", "Pusula", "Kiraz", "Sokak", "Terazi", "Fener", "Yelken", "Kumru", "Zeytin", "Badem", "Merdiven", "Avlu", "Papatya", "Çınar", "Kedi", "Köprü", "Leylek", "Limon", "Pencere", "Saksı", "Tarçın", "Uçurtma", "Çakıl", "Bahçe", "Düğme", "Salkım", "Kibrit", "Deniz", "Balkon", "Mandal", "Tepsi", "Sepet", "Kaktüs", "Ayna", "Yaprak", "Kuyruk"]
export function bizName(seed, type, big) { const h = hash(`${SET.seed}isletme:${seed}`); return big ? `${N[(h >>> 8) % N.length]} ${type} Grubu` : `${A[h % A.length]} ${N[(h >>> 8) % N.length]} ${type}` }

const F = ["Nuray", "Halil", "Sevgi", "Cihan", "Gönül", "Rafet", "Perihan", "İlker", "Şule", "Bora", "Hülya", "Taner", "Nilay", "Ercan", "Yeliz", "Fikret", "Aylin", "Selçuk", "Berrin", "Orhan", "Damla", "Kadir", "Müge", "Vedat", "Tuğba", "Nihat", "Ezgi", "Rüstem", "Pervin", "Akın", "İrem", "Sadık"]
const L = ["Alakır", "Benlice", "Çıralı", "Dereköy", "Erguvan", "Fıratlı", "Gökdere", "Harmancı", "Işıkara", "Kavaklı", "Limoncu", "Menekşe", "Narlı", "Ovacık", "Pınarlı", "Rüzgârlı", "Sarnıç", "Taşköprü", "Uğurca", "Yaylacı", "Zeytinci", "Akçadağ", "Bağlarbaşı", "Cevizli", "Dutluk", "Elmacık", "Göçerler", "Hanyeri", "İncirli", "Kirazlı"]
const used = new Set(PEOPLE.map((p) => p.name))
/** Tohumlu, tekrarsız kişi adı */
export function fakePerson(key) {
  const r = rng(`kisi:${key}`)
  for (let i = 0; i < 40; i++) { const n = `${r.pick(F)} ${r.pick(L)}`; if (!used.has(n)) { used.add(n); return n } }
  return `${r.pick(F)} ${r.pick(L)}`
}
export const NOTES = ["Vitrin düzenli, tanıtım ekranı açık.", "Yeni satışçı kurulumu tek başına yaptı.", "Yenileme aramaları geriden geliyor.", "Rafta iki terminal bekliyor.", "Hafta içi öğleden sonra yoğun, destek yetişiyor.", "Kasa paketine ilgi yüksek.", "Randevu paketini anlatmakta zorlanıyorlar.", "Şikâyetler aynı gün kapanıyor.", "Komşu caddeden üç yeni işletme geldi.", "Sadakat paketi için örnek istediler."]
/** Kaydı tutulmayan ad: aynı anahtar hep aynı kişi (çok sayıda müşteri yetkilisi için; tekrar edebilir) */
export function nameFor(key) { const h = hash(`${SET.seed}${key}`); return `${F[h % F.length]} ${L[(h >>> 9) % L.length]}` }
