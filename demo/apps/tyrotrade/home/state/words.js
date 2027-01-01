// Anasayfanın dili: uygulamada seçili dil (Türkçe; öteki dillerde İngilizce). React yok, sohbet asistanı da kullanır.
import { CARGO } from "@/lib/fixtures/sets"
import { getAppLocale } from "@/lib/numberLocale"

let letter = false
export const lang = () => (!letter && getAppLocale() === "tr" ? "tr" : "en")
/** tx("Bugün", "Today") */
export const tx = (tr, en) => (lang() === "tr" ? tr : en)
/** Mektuplar hep İngilizcedir: alıcılar yabancı acente, armatör ve broker */
export function inEnglish(f) { letter = true; try { return f() } finally { letter = false } }
/** Cümle içinde: "Soda külü" → "soda külü". Özel adlara uygulanmaz. */
export const low = (s) => String(s ?? "").toLocaleLowerCase(lang())
/** 1 day · 3 days · 3 gün */
export const days = (n) => tx(`${n} gün`, `${n} ${n === 1 ? "day" : "days"}`)

/** Verideki İngilizce ad → Türkçesi. Gemi, liman, şirket ve kişi adları çevrilmez. */
const TR = {
  // bekleme ve sapma nedenleri
  "Berth given to an earlier booking": "Rıhtım önceki rezervasyona verildi", "Certificate of origin not released": "Menşe belgesi henüz çıkmadı", "Receiver's silo is full": "Alıcının silosu dolu", "First in the berth line": "Rıhtım sırasında ilk",
  "Headwind south of the Sunda Strait": "Sunda Boğazı'nın güneyinde ters rüzgâr", "Weather and current": "Hava ve akıntı", "Traffic on the way": "Yol trafiği",
  "Lab test result is pending": "Test sonucu bekleniyor", "Importer has not cleared customs yet": "Alıcı gümrüğü henüz bitirmedi", "Truck line at the border": "Sınırda tır kuyruğu", "Import permit not released": "İthalat izni çıkmadı", "Snow on the pass near Sofia": "Sofya yakınında geçitte kar", "Ferry line on the Caspian": "Hazar'da feribot sırası",
  // belgeler
  "Bill of lading": "Konşimento", Insurance: "Sigorta", "Certificate of origin": "Menşe belgesi", "Quality certificate": "Kalite belgesi", "Weight certificate": "Tartı belgesi", "Discharge report": "Boşaltma raporu",
  "CMR waybill": "CMR belgesi", "Rail waybill": "Demiryolu senedi", "Air waybill": "Hava konşimentosu", "Packing list": "Çeki listesi", "Delivery receipt": "Teslim belgesi", "Export declaration": "İhracat beyannamesi",
  // yükler
  "Soda Ash": "Soda külü", Clinker: "Klinker", "White Cement": "Beyaz çimento", Ilmenite: "İlmenit", Barite: "Barit", "Wood Pellets": "Odun peleti", Bentonite: "Bentonit", "Zircon Sand": "Zirkon kumu", Talc: "Talk", "Glaze Frit": "Sır friti", "Ceramic Pigment": "Seramik pigmenti", "Cobalt Oxide": "Kobalt oksit", Feldspar: "Feldspat",
  // yolun durakları
  "Hainan Strait": "Hainan Boğazı", "South China Sea": "Güney Çin Denizi", "Suez Canal": "Süveyş Kanalı", "Indian Ocean": "Hint Okyanusu", Gibraltar: "Cebelitarık", "Panama Canal": "Panama Kanalı", "Canary Islands": "Kanarya Adaları", "Gulf of Guinea": "Gine Körfezi",
  "Mascarene Basin": "Maskaren Havzası", "Sunda Strait": "Sunda Boğazı", "Gulf of Aden": "Aden Körfezi", "Danish Straits": "Danimarka Boğazları", "English Channel": "Manş Denizi", "Cape Matapan": "Matapan Burnu", "Strait of Sicily": "Sicilya Kanalı",
  "Cape Comorin": "Komorin Burnu", "Malacca Strait": "Malakka Boğazı", "Arabian Sea": "Umman Denizi", "Mozambique Channel": "Mozambik Kanalı", "Coastal waters": "Kıyı suları", "Open sea": "Açık deniz",
  Vienna: "Viyana", Sofia: "Sofya", Almaty: "Almatı", "Caspian ferry": "Hazar feribotu", "Caspian Sea": "Hazar Denizi", Baku: "Bakü", Kolkata: "Kalküta", Cairo: "Kahire", Piraeus: "Pire", Calais: "Calais",
  // gider kalemleri ve masalar
  Freight: "Navlun", "Loading survey": "Yükleme gözetimi", "Discharge survey": "Boşaltma gözetimi", Brokerage: "Komisyon", "Supplier interest": "Satıcı faizi", Demurrage: "Demuraj", Detention: "Detention", Despatch: "Despatch", "Port agency": "Liman acentesi",
  "Duty desk": "Nöbetçi masa", "Booking desk": "Rezervasyon masası", "Chartering desk": "Kiralama masası",
}
export const word = (en) => (lang() === "tr" ? CARGO[en]?.tr ?? TR[en] ?? en : en)
