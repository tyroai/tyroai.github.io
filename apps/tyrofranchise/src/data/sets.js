// Veri setleri: ana uygulamadaki yedi setin bayi yüzü. Ürünler, müşteri türleri ve cihazlar setten gelir; kurallar hepsinde aynıdır.
// Hepsi kurgu: ad, fiyat ve pay hiçbir gerçek firmayı anlatmaz. Seçim bütün tyro uygulamalarında ortaktır (`demo-dataset`).
import { rng } from "@tyro/ui/lib/rng.js"
import { datasetId } from "@tyro/world/datasets.js"

/** [kimlik, ad, aylık bedel, cihaz ister mi, fiyat esnekliği, yenileme eğilimi farkı, satış payı, açıklama, simge] */
const p = (id, name, price, term, el, keep, share, note, icon) => ({ id, name, price, term, el, keep, share, note, icon })
const w = (list) => list.map(([id, name, ...v]) => ({ id, name, w: v }))
/** Türlerin ürün eğilimi elle yazılmadıysa addan türer */
const t = (names) => names.map((name) => { const r = rng(`tur:${name}`); return { id: name, name, w: Array.from({ length: 6 }, () => r.int(1, 8)) } })

const SETS = {
  ana: {
    models: ["tyro Kutu", "tyro Mini"],
    packages: [
      p("asistan", "Asistan", 1190, false, 0.58, 0.03, 17, "Müşteriye yazılı ve sesli yanıt", "sohbet"), p("kasa", "Kasa", 1340, true, 0.45, 0, 27, "Satış ve tahsilat terminali", "kasa"), p("stok", "Stok", 960, true, 0.55, -0.02, 17, "Raf sayımı ve sipariş önerisi", "kutu"),
      p("randevu", "Randevu", 870, false, 0.5, 0.02, 18, "Takvim ve hatırlatma", "takvim"), p("sadakat", "Sadakat", 640, false, 0.78, -0.05, 12, "Puan ve geri çağırma", "hediye"), p("rapor", "Rapor", 520, false, 0.86, 0.01, 9, "Günlük özet ve öngörü", "rapor"),
    ],
    types: w([["kafe", "Kafe", 4, 5, 2, 0, 3, 1], ["lokanta", "Lokanta", 3, 6, 3, 1, 2, 1], ["kuafor", "Kuaför", 2, 1, 1, 8, 3, 1], ["butik", "Butik", 2, 5, 4, 0, 3, 1], ["market", "Market", 1, 6, 6, 0, 1, 2], ["firin", "Fırın", 1, 6, 3, 0, 1, 1], ["klinik", "Klinik", 5, 1, 1, 8, 0, 1], ["spor", "Spor Salonu", 3, 2, 0, 6, 2, 1], ["cicek", "Çiçekçi", 3, 4, 3, 1, 1, 1], ["servis", "Oto Servis", 3, 2, 4, 5, 0, 2], ["kirtasiye", "Kırtasiye", 1, 5, 5, 0, 1, 1], ["veteriner", "Veteriner", 3, 1, 2, 7, 1, 1]]),
  },
  "beyaz-esya": {
    scale: 1.14, turn: 5, models: ["Nöbetçi S2", "Nöbetçi Mini"],
    packages: [
      p("nobet", "Uzaktan Bakım", 1480, true, 0.44, 0.02, 26, "Cihaz arıza vermeden haber verir", "bakim"), p("enerji", "Enerji İzleme", 1120, true, 0.52, 0, 19, "Priz priz tüketim ve tasarruf", "enerji"), p("filtre", "Filtre Aboneliği", 690, false, 0.72, -0.04, 18, "Zamanı gelince kapıya gelir", "filtre"),
      p("garanti", "Ek Garanti", 840, false, 0.56, 0.03, 17, "Beş yıla kadar parça ve işçilik", "kalkan"), p("servis", "Hızlı Servis", 1260, false, 0.5, -0.02, 12, "Aynı gün usta", "usta"), p("rapor", "Rapor", 480, false, 0.86, 0.01, 8, "Aylık cihaz karnesi", "rapor"),
    ],
    types: t(["Otel", "Yurt", "Çamaşırhane", "Kafe", "Pastane", "Site Yönetimi", "Kreş", "Lokanta", "Huzurevi", "Okul", "Apart", "Spor Salonu"]),
  },
  teknoloji: {
    scale: 0.88, turn: 9, models: ["Düğüm X1", "Düğüm Cep"],
    packages: [
      p("yedek", "Yedekleme", 1390, false, 0.42, 0.04, 21, "Her gece şifreli kopya", "bulut"), p("ag", "Ağ Kutusu", 1620, true, 0.46, 0.01, 24, "Kopmayan internet, ayrı misafir ağı", "ag"), p("goz", "Kamera", 1180, true, 0.55, -0.01, 18, "Olay anını kendisi bulur", "kamera"),
      p("destek", "Uzak Destek", 980, false, 0.5, 0.02, 16, "Beş dakikada bağlantı", "sohbet"), p("kalkan", "Güvenlik", 890, false, 0.6, -0.03, 13, "Zararlı ve sızıntı koruması", "kalkan"), p("rapor", "Rapor", 540, false, 0.86, 0.01, 8, "Haftalık sistem özeti", "rapor"),
    ],
    types: t(["Mimarlık", "Ajans", "Muhasebe", "Kurs", "Atölye", "Depo", "Klinik", "Mağaza", "Hukuk Bürosu", "Matbaa", "Stüdyo", "Kütüphane"]),
  },
  tarim: {
    scale: 0.94, turn: 14, models: ["Filiz İstasyon", "Filiz Uç"],
    packages: [
      p("sulama", "Sulama", 1560, true, 0.43, 0.02, 27, "Vanayı toprağa göre açar", "damla"), p("hava", "Hava İstasyonu", 1240, true, 0.48, 0, 20, "Don ve fırtına uyarısı", "hava"), p("toprak", "Toprak Takibi", 990, true, 0.55, -0.02, 16, "Nem ve besin ölçümü", "toprak"),
      p("uydu", "Uydu Görüntüsü", 760, false, 0.62, 0.01, 15, "Haftalık gelişim haritası", "uydu"), p("danisman", "Danışman", 1080, false, 0.5, -0.03, 14, "Ziraat mühendisiyle görüşme", "sohbet"), p("rapor", "Rapor", 450, false, 0.86, 0.01, 8, "Sezon defteri", "rapor"),
    ],
    types: t(["Bağ", "Zeytinlik", "Sera", "Meyve Bahçesi", "Fidanlık", "Mandıra", "Kümes", "Kooperatif", "Değirmen", "Çiftlik", "Arılık", "Çeltik Tarlası"]),
  },
  otomotiv: {
    scale: 1.06, turn: 12, models: ["İz Takip 4", "İz Mini"],
    packages: [
      p("takip", "Araç Takip", 1290, true, 0.44, 0.02, 28, "Konum, hız ve yakıt", "konum"), p("ariza", "Arıza Okuma", 1410, true, 0.47, 0, 18, "Araç söylemeden önce bilir", "bakim"), p("lastik", "Lastik Sensörü", 920, true, 0.58, -0.03, 15, "Basınç ve diş derinliği", "lastik"),
      p("filo", "Filo Paneli", 1080, false, 0.5, 0.03, 17, "Bütün araçlar tek ekranda", "filo"), p("randevu", "Servis Randevusu", 780, false, 0.55, 0.01, 14, "Bakım günü kendiliğinden", "takvim"), p("rapor", "Rapor", 490, false, 0.86, 0.01, 8, "Sürücü ve yakıt karnesi", "rapor"),
    ],
    types: t(["Oto Servis", "Lastikçi", "Galeri", "Filo Kiralama", "Kurye", "Nakliye", "Taksi Durağı", "Oto Yıkama", "Ekspertiz", "Sürücü Kursu", "Kaporta", "Yedek Parça"]),
  },
  "gida-icecek": {
    scale: 1.22, turn: 23, models: ["Serin Göz", "Serin Uç"],
    packages: [
      p("soguk", "Soğuk Zincir", 1180, true, 0.42, 0.03, 24, "Dolap ısısını gece gündüz izler", "soguk"), p("kasa", "Kasa", 1340, true, 0.45, 0, 22, "Satış ve tahsilat terminali", "kasa"), p("stok", "Stok", 940, true, 0.55, -0.02, 17, "Bitmeden sipariş önerir", "kutu"),
      p("siparis", "Paket Sipariş", 1120, false, 0.6, -0.04, 17, "Bütün kanallar tek ekranda", "paket"), p("menu", "Menü", 590, false, 0.74, 0.01, 12, "Karekodla güncel menü", "menu"), p("rapor", "Rapor", 470, false, 0.86, 0.01, 8, "Günlük satış ve fire", "rapor"),
    ],
    types: t(["Kafe", "Lokanta", "Fırın", "Pastane", "Büfe", "Market", "Şarküteri", "Kantin", "Dondurmacı", "Kahvaltı Evi", "Manav", "Balıkçı"]),
  },
  saglik: {
    scale: 0.82, turn: 25, models: ["Nabız İstasyon", "Nabız Uç"],
    packages: [
      p("randevu", "Randevu", 1150, false, 0.46, 0.04, 23, "Takvim, hatırlatma ve boşluk doldurma", "takvim"), p("isi", "Isı Takip", 1280, true, 0.42, 0.02, 20, "Aşı ve ilaç dolabını izler", "soguk"), p("dolap", "Stok Dolabı", 1460, true, 0.48, 0, 16, "Son kullanma tarihini kendisi sayar", "kutu"),
      p("mesaj", "Hasta Mesajı", 790, false, 0.6, -0.02, 18, "Sonuç ve kontrol bildirimi", "sohbet"), p("arsiv", "Arşiv", 860, false, 0.52, 0.01, 14, "Dosyalar tek yerde, güvende", "bulut"), p("rapor", "Rapor", 560, false, 0.86, 0.01, 9, "Haftalık doluluk özeti", "rapor"),
    ],
    types: t(["Klinik", "Diş Kliniği", "Eczane", "Optik", "Laboratuvar", "Fizyoterapi", "Veteriner", "Medikal", "Psikolog", "Diyetisyen", "Görüntüleme", "Bakımevi"]),
  },
}

const id = SETS[datasetId()] ? datasetId() : "ana"
/** scale: ağın büyüklüğü · turn: yer listesinde hikâyelerin kaç sıra kaydığı · key: kayıt anahtarı (her setin kararları kendinde kalır) */
export const SET = { scale: 1, turn: 0, ...SETS[id], id, seed: id === "ana" ? "" : `${id}:`, key: (k) => (id === "ana" ? k : `${k}.${id}`) }
